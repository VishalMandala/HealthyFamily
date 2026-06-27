'use server';

import { createClient } from '@/lib/supabase/server';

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
    .select('id, first_name, last_name')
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
