// ============================================================
// HealthyFamily — Supabase Realtime Subscription Manager
// ============================================================

import { createClient } from '@/lib/supabase/client';
import { useDoctorStore } from '@/lib/store/doctors';
import { useVisitStore } from '@/lib/store/visits';
import type { RealtimeChannel } from '@supabase/supabase-js';

let channel: RealtimeChannel | null = null;

/**
 * Subscribes to Supabase Realtime channels for doctors, visits, and appointments.
 * On each event, dispatches to the appropriate Zustand store to update local state.
 *
 * @returns A cleanup function that unsubscribes from all channels.
 */
export function subscribeToRealtime(): () => void {
  const supabase = createClient();

  const channelName = `healthyfamily-realtime-${Date.now()}`;
  channel = supabase
    .channel(channelName)
    // ── Doctors ───────────────────────────────────────────
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'doctors' },
      (payload) => {
        useDoctorStore.getState()._handleRealtimeInsert(payload.new);
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'doctors' },
      (payload) => {
        useDoctorStore.getState()._handleRealtimeUpdate(payload.new);
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'doctors' },
      (payload) => {
        useDoctorStore.getState()._handleRealtimeDelete(payload.old);
      }
    )
    // ── Visits ────────────────────────────────────────────
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'visits' },
      (payload) => {
        useVisitStore.getState()._handleRealtimeInsert(payload.new);
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'visits' },
      (payload) => {
        useVisitStore.getState()._handleRealtimeUpdate(payload.new);
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'visits' },
      (payload) => {
        useVisitStore.getState()._handleRealtimeDelete(payload.old);
      }
    )
    .subscribe();

  return () => {
    if (channel) {
      supabase.removeChannel(channel);
      channel = null;
    }
  };
}
