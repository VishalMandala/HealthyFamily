import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';

export interface PediatricGrowthLog {
  id: string;
  profileId: string;
  logDate: string;
  weightKg?: number;
  heightCm?: number;
  headCircCm?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface GrowthState {
  logs: PediatricGrowthLog[];
  isLoading: boolean;
  error: string | null;
  initialized: boolean;
  
  initialize: () => Promise<void>;
  getLogsForProfile: (profileId: string) => PediatricGrowthLog[];
  addLog: (log: Omit<PediatricGrowthLog, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateLog: (id: string, updates: Partial<Omit<PediatricGrowthLog, 'id' | 'profileId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;
}

export const useGrowthStore = create<GrowthState>()((set, get) => ({
  logs: [],
  isLoading: false,
  error: null,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    
    set({ isLoading: true, error: null });
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('pediatric_growth_logs')
        .select('*')
        .order('log_date', { ascending: true });

      if (error) throw error;

      if (data) {
        set({
          logs: data.map(d => ({
            id: d.id,
            profileId: d.profile_id,
            logDate: d.log_date,
            weightKg: d.weight_kg ? Number(d.weight_kg) : undefined,
            heightCm: d.height_cm ? Number(d.height_cm) : undefined,
            headCircCm: d.head_circ_cm ? Number(d.head_circ_cm) : undefined,
            notes: d.notes,
            createdAt: d.created_at,
            updatedAt: d.updated_at,
          })),
          initialized: true,
          isLoading: false
        });
      }
    } catch (err: any) {
      console.error('Error fetching growth logs:', JSON.stringify(err, null, 2));
      set({ error: err.message, isLoading: false });
    }
  },

  getLogsForProfile: (profileId: string) => {
    return get().logs.filter(log => log.profileId === profileId);
  },

  addLog: async (log) => {
    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from('pediatric_growth_logs')
        .insert({
          profile_id: log.profileId,
          log_date: log.logDate,
          weight_kg: log.weightKg,
          height_cm: log.heightCm,
          head_circ_cm: log.headCircCm,
          notes: log.notes
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        const newLog: PediatricGrowthLog = {
          id: data.id,
          profileId: data.profile_id,
          logDate: data.log_date,
          weightKg: data.weight_kg ? Number(data.weight_kg) : undefined,
          heightCm: data.height_cm ? Number(data.height_cm) : undefined,
          headCircCm: data.head_circ_cm ? Number(data.head_circ_cm) : undefined,
          notes: data.notes,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
        
        set(state => ({
          logs: [...state.logs, newLog].sort((a, b) => 
            new Date(a.logDate).getTime() - new Date(b.logDate).getTime()
          )
        }));
      }
    } catch (err: any) {
      console.error('Error adding growth log:', JSON.stringify(err, null, 2));
      throw err;
    }
  },

  updateLog: async (id, updates) => {
    const supabase = createClient();
    try {
      const dbUpdates: any = {};
      if (updates.logDate !== undefined) dbUpdates.log_date = updates.logDate;
      if (updates.weightKg !== undefined) dbUpdates.weight_kg = updates.weightKg;
      if (updates.heightCm !== undefined) dbUpdates.height_cm = updates.heightCm;
      if (updates.headCircCm !== undefined) dbUpdates.head_circ_cm = updates.headCircCm;
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

      const { error } = await supabase
        .from('pediatric_growth_logs')
        .update(dbUpdates)
        .eq('id', id);

      if (error) throw error;

      set(state => ({
        logs: state.logs.map(log => 
          log.id === id 
            ? { ...log, ...updates } 
            : log
        ).sort((a, b) => 
          new Date(a.logDate).getTime() - new Date(b.logDate).getTime()
        )
      }));
    } catch (err: any) {
      console.error('Error updating growth log:', JSON.stringify(err, null, 2));
      throw err;
    }
  },

  deleteLog: async (id) => {
    const supabase = createClient();
    try {
      const { error } = await supabase
        .from('pediatric_growth_logs')
        .delete()
        .eq('id', id);

      if (error) throw error;

      set(state => ({
        logs: state.logs.filter(log => log.id !== id)
      }));
    } catch (err: any) {
      console.error('Error deleting growth log:', JSON.stringify(err, null, 2));
      throw err;
    }
  }
}));
