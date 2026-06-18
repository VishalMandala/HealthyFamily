'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function updatePatientProfile(profileId: string, data: { name?: string; date_of_birth?: string; gender?: string; blood_group?: string; emergency_contacts?: any }) {
  const supabase = await createClient();

  // 1. Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Not authenticated');

  // 2. Update profile
  const { data: updatedProfile, error } = await supabase
    .from('patient_profiles')
    .update(data)
    .eq('id', profileId)
    .select()
    .single();

  if (error) {
    console.error('Error updating profile:', error);
    throw new Error('Failed to update profile: ' + error.message);
  }

  revalidatePath('/profiles');
  return updatedProfile;
}

export async function createPatientProfile(familyId: string, data: { name: string; date_of_birth: string; gender: string; blood_group: string; emergency_contacts?: any }) {
  const supabase = await createClient();

  // 1. Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Not authenticated');

  // 2. Insert profile
  const { data: newProfile, error } = await supabase
    .from('patient_profiles')
    .insert({
      family_id: familyId,
      ...data
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating profile:', error);
    throw new Error('Failed to create profile: ' + error.message);
  }

  revalidatePath('/profiles');
  return newProfile;
}
