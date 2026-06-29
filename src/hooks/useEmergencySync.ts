'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export type OfflineEmergencyData = {
  lastSync: string;
  familyMembers: {
    id: string;
    first_name: string;
    last_name: string;
    blood_group: string;
    date_of_birth: string;
    emergency_contacts: any;
    medications: any[];
    conditions: any[];
    allergies: any[];
  }[];
};

export function useEmergencySync() {
  const [isOnline, setIsOnline] = useState(typeof window !== 'undefined' ? navigator.onLine : true);
  const [offlineData, setOfflineData] = useState<OfflineEmergencyData | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Load from local storage initially
    const stored = localStorage.getItem('hf_emergency_data');
    if (stored) {
      try {
        setOfflineData(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse offline data', e);
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (isOnline) {
      syncEmergencyData();
    }
  }, [isOnline]);

  const syncEmergencyData = async () => {
    setSyncing(true);
    const supabase = createClient();
    
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return;

      // 1. Get family ID for current user
      const { data: familyMember } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', userData.user.id)
        .single();
        
      if (!familyMember?.family_id) return;

      // 2. Get all patient profiles in the family
      const { data: profiles } = await supabase
        .from('patient_profiles')
        .select('*')
        .eq('family_id', familyMember.family_id);

      if (!profiles) return;

      // 3. For each profile, fetch their active medications and health metrics/allergies
      const enrichedProfiles = await Promise.all(
        profiles.map(async (profile) => {
          const { data: medications } = await supabase
            .from('medications')
            .select('*')
            .eq('patient_profile_id', profile.id)
            .eq('status', 'active');
            
          return {
            id: profile.id,
            first_name: profile.first_name,
            last_name: profile.last_name,
            blood_group: profile.blood_group,
            date_of_birth: profile.date_of_birth,
            emergency_contacts: profile.emergency_contacts,
            medications: medications || [],
            // Placeholder for allergies/conditions if we want to expand schema
            allergies: [], 
            conditions: []
          };
        })
      );

      const payload: OfflineEmergencyData = {
        lastSync: new Date().toISOString(),
        familyMembers: enrichedProfiles
      };

      localStorage.setItem('hf_emergency_data', JSON.stringify(payload));
      setOfflineData(payload);
      
    } catch (error) {
      console.error('Error syncing emergency data:', error);
    } finally {
      setSyncing(false);
    }
  };

  return { isOnline, offlineData, syncing, forceSync: syncEmergencyData };
}
