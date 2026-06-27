'use client';

import { useEffect, useCallback } from 'react';
import { db } from '@/lib/offline/db';
import { createClient } from '@/lib/supabase/client';
import { useMedicationStore } from '@/lib/store';
import { toast } from 'sonner';

export function SyncEngine() {
  const syncOfflineQueue = useCallback(async () => {
    if (typeof window === 'undefined' || !navigator.onLine) return;

    const pendingJobs = await db.sync_queue
      .where('status')
      .equals('pending')
      .toArray();

    if (pendingJobs.length === 0) return;
    
    // Optional: Toast indicating sync started if there are many items
    if (pendingJobs.length > 2) {
      toast.info(`Syncing ${pendingJobs.length} offline changes...`);
    }

    const supabase = createClient();
    
    for (const job of pendingJobs) {
      try {
        await db.sync_queue.update(job.id!, { status: 'processing' });
        
        if (job.action === 'INSERT_MEDICATION') {
          const { error } = await supabase.from('medications').insert(job.payload);
          if (error) throw error;
        } 
        else if (job.action === 'INSERT_MEDICATION_LOG') {
          const { tempId, ...dbPayload } = job.payload;
          const { data, error } = await supabase.from('medication_logs').insert(dbPayload).select().single();
          if (error) throw error;
          
          if (data) {
             const store = useMedicationStore.getState();
             const logs = store.medicationLogs.map(l => 
               l.id === tempId ? { ...l, id: data.id, loggedAt: data.logged_at } : l
             );
             useMedicationStore.setState({ medicationLogs: logs });
          }
        }
        else if (job.action === 'UPDATE_MEDICATION_LOG') {
          const { id, status } = job.payload;
          const { error } = await supabase.from('medication_logs').update({ status }).eq('id', id);
          if (error) throw error;
        }

        // Successfully synced, remove from queue
        await db.sync_queue.delete(job.id!);
        
      } catch (err: any) {
        console.error(`Sync job failed (ID: ${job.id}):`, err);
        await db.sync_queue.update(job.id!, { 
          status: 'pending', // Re-queue
          retryCount: job.retryCount + 1,
          error: err.message
        });
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener('online', syncOfflineQueue);
    window.addEventListener('trigger-sync', syncOfflineQueue);
    syncOfflineQueue();

    return () => {
      window.removeEventListener('online', syncOfflineQueue);
      window.removeEventListener('trigger-sync', syncOfflineQueue);
    };
  }, [syncOfflineQueue]);

  return null;
}
