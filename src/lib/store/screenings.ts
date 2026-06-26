import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';

export interface ScreeningCompletion {
  id: string;
  profile_id: string;
  guideline_id: string;
  completed_date: string;
  result_notes?: string | null;
  created_at: string;
}

interface ScreeningState {
  completions: Record<string, ScreeningCompletion[]>; // mapped by profile_id
  isLoading: boolean;
  error: string | null;
  
  fetchCompletions: (profileId: string) => Promise<void>;
  logScreening: (completion: Omit<ScreeningCompletion, 'id' | 'created_at'>) => Promise<boolean>;
  deleteScreening: (id: string, profileId: string) => Promise<boolean>;
}

export const useScreeningStore = create<ScreeningState>((set, get) => ({
  completions: {},
  isLoading: false,
  error: null,

  fetchCompletions: async (profileId: string) => {
    set({ isLoading: true, error: null });
    const supabase = createClient();
    
    try {
      const { data, error } = await supabase
        .from('screening_completions')
        .select('*')
        .eq('profile_id', profileId)
        .order('completed_date', { ascending: false });

      if (error) throw error;

      set((state) => ({
        completions: {
          ...state.completions,
          [profileId]: data || [],
        },
        isLoading: false
      }));
    } catch (err: any) {
      console.error('Error fetching screening completions:', JSON.stringify(err, null, 2), err);
      set({ error: err.message, isLoading: false });
    }
  },

  logScreening: async (completion: Omit<ScreeningCompletion, 'id' | 'created_at'>) => {
    const supabase = createClient();
    set({ isLoading: true, error: null });
    
    try {
      const customId = crypto.randomUUID();
      const insertData = { ...completion, id: customId };
      
      const { error } = await supabase
        .from('screening_completions')
        .insert(insertData);

      if (error) throw error;

      // Optimistically update
      const newCompletion: ScreeningCompletion = {
        ...insertData,
        created_at: new Date().toISOString()
      };

      set((state) => {
        const currentProfileCompletions = state.completions[completion.profile_id] || [];
        return {
          completions: {
            ...state.completions,
            [completion.profile_id]: [newCompletion, ...currentProfileCompletions].sort((a, b) => 
              new Date(b.completed_date).getTime() - new Date(a.completed_date).getTime()
            ),
          },
          isLoading: false
        };
      });
      
      return true;
    } catch (err: any) {
      console.error('Error logging screening:', JSON.stringify(err, null, 2), err);
      set({ error: err.message, isLoading: false });
      return false;
    }
  },

  deleteScreening: async (id: string, profileId: string) => {
    const supabase = createClient();
    set({ isLoading: true, error: null });
    
    try {
      const { error } = await supabase
        .from('screening_completions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      set((state) => {
        const currentProfileCompletions = state.completions[profileId] || [];
        return {
          completions: {
            ...state.completions,
            [profileId]: currentProfileCompletions.filter(c => c.id !== id),
          },
          isLoading: false
        };
      });
      
      return true;
    } catch (err: any) {
      console.error('Error deleting screening:', err);
      set({ error: err.message, isLoading: false });
      return false;
    }
  }
}));
