'use client';

import { useEffect } from 'react';
import { 
  useFamilyStore,
  useProfileStore,
  useHealthIntelligenceStore, 
  useVaultStore, 
  useMedicationStore, 
  useVaccinationStore,
  useAppointmentStore,
  usePregnancyStore,
  usePrescriptionStore,
  useActivityStore,
  useNotificationStore,
  useDoctorStore,
  useHospitalStore,
  useVisitStore,
  useInsuranceStore
} from '@/lib/store';
import { createClient } from '@/lib/supabase/client';
import { subscribeToRealtime } from '@/lib/supabase/realtime';

export function SupabaseSyncProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const syncData = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Initialize family first to ensure Personal Space auto-provisioning completes
        await useFamilyStore.getState().initialize();
        
        const family = useFamilyStore.getState().family;
        
        // If they have no family and aren't already on the onboarding page, doctor dashboard, or admin portal, redirect them
        if (!family && !window.location.pathname.includes('/onboarding') && !window.location.pathname.includes('/doctor-dashboard') && !window.location.pathname.startsWith('/admin')) {
          window.location.href = '/onboarding';
          return;
        }
        
        // Hydrate all other stores from Postgres
        await Promise.all([
          useProfileStore.getState().initialize(),
          useHealthIntelligenceStore.getState().initialize(),
          useVaultStore.getState().initialize(),
          useMedicationStore.getState().initialize(),
          useVaccinationStore.getState().initialize(),
          useAppointmentStore.getState().initialize(),
          usePregnancyStore.getState().initialize(),
          usePrescriptionStore.getState().initialize(),
          useActivityStore.getState().initialize(),
          useNotificationStore.getState().initialize(),
          useDoctorStore.getState().initialize(),
          useHospitalStore.getState().initialize(),
          useVisitStore.getState().initialize(),
          useInsuranceStore.getState().initialize(),
        ]);

        // Subscribe to Supabase Realtime for live updates
        unsubscribe = subscribeToRealtime();
      }
    };

    syncData();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return <>{children}</>;
}
