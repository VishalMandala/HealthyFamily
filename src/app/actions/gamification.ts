'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
export async function getFamilyGamification() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // 1. Get family ID
  const { data: familyMember } = await supabase
    .from('family_members')
    .select('family_id')
    .eq('user_id', user.id)
    .single();

  if (!familyMember?.family_id) return { streaks: [], earnedBadges: [], allBadges: [] };
  const familyId = familyMember.family_id;

  // 2. Get profiles for this family
  const { data: profiles } = await supabase
    .from('patient_profiles')
    .select('id, name, xp, level, avatar_url')
    .eq('family_id', familyId);

  if (!profiles || profiles.length === 0) return { streaks: [], earnedBadges: [], allBadges: [] };
  const profileIds = profiles.map(p => p.id);

  // 3. Get all badges dictionary
  const { data: allBadges } = await supabase
    .from('badges')
    .select('*');

  // 4. Get streaks
  const { data: streaks } = await supabase
    .from('adherence_streaks')
    .select('*')
    .in('profile_id', profileIds);

  // 5. Get earned badges
  const { data: earnedBadges } = await supabase
    .from('earned_badges')
    .select('*')
    .in('profile_id', profileIds);

  return {
    profiles,
    streaks: streaks || [],
    earnedBadges: earnedBadges || [],
    allBadges: allBadges || []
  };
}

export async function awardXP(profileId: string, amount: number) {
  try {
    const supabase = await createClient();

    // Fetch current XP
    const { data: profile, error: fetchError } = await supabase
      .from('patient_profiles')
      .select('xp')
      .eq('id', profileId)
      .single();

    if (fetchError || !profile) {
      throw fetchError || new Error('Profile not found');
    }

    const newXp = profile.xp + amount;

    // Trigger update (which will fire handle_patient_xp_update if level crossed)
    const { error: updateError } = await supabase
      .from('patient_profiles')
      .update({ xp: newXp })
      .eq('id', profileId);

    if (updateError) throw updateError;
    
    revalidatePath('/dashboard');
    revalidatePath('/milestones');
    return { success: true, newXp };
  } catch (error: any) {
    console.error('awardXP error:', error);
    return { success: false, error: error.message };
  }
}

