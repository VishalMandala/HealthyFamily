'use server';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );
}

export async function getPharmacistStats() {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('pharmacist_stats')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error && error.code === 'PGRST116') {
    // Return default stats if none exist
    return {
      total_points: 0,
      current_level: 1,
      current_streak: 0,
      category_mastery: {},
    };
  }

  if (error) throw error;
  return data;
}

export async function submitQuizAnswer(
  isCorrect: boolean,
  category: string,
  difficulty: string
) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  // Fetch current stats
  const { data: stats, error: fetchError } = await supabase
    .from('pharmacist_stats')
    .select('*')
    .eq('user_id', user.id)
    .single();

  let currentStats = stats;

  if (fetchError && fetchError.code === 'PGRST116') {
    // Create new stats row
    const { data: newStats, error: insertError } = await supabase
      .from('pharmacist_stats')
      .insert({
        user_id: user.id,
        total_points: 0,
        current_level: 1,
        current_streak: 1,
        last_played_date: new Date().toISOString().split('T')[0],
        category_mastery: {},
      })
      .select()
      .single();
    
    if (insertError) throw insertError;
    currentStats = newStats;
  } else if (fetchError) {
    throw fetchError;
  }

  // Calculate points
  let pointsAwarded = 0;
  if (isCorrect) {
    switch (difficulty) {
      case 'easy': pointsAwarded = 10; break;
      case 'medium': pointsAwarded = 20; break;
      case 'hard': pointsAwarded = 30; break;
      default: pointsAwarded = 10; break;
    }
  }

  // Update points and mastery
  const newTotalPoints = currentStats.total_points + pointsAwarded;
  const newLevel = Math.floor(newTotalPoints / 100) + 1; // Level up every 100 points

  const mastery = currentStats.category_mastery || {};
  if (isCorrect) {
    mastery[category] = (mastery[category] || 0) + 1;
  }

  // Update streak logic
  const today = new Date().toISOString().split('T')[0];
  let newStreak = currentStats.current_streak;
  
  if (currentStats.last_played_date !== today) {
    const lastPlayed = new Date(currentStats.last_played_date || '2000-01-01');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (lastPlayed.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0]) {
      newStreak += 1;
    } else {
      newStreak = 1; // Reset streak
    }
  }

  // Save back to DB
  const { error: updateError } = await supabase
    .from('pharmacist_stats')
    .update({
      total_points: newTotalPoints,
      current_level: newLevel,
      current_streak: newStreak,
      last_played_date: today,
      category_mastery: mastery,
    })
    .eq('user_id', user.id);

  if (updateError) throw updateError;

  // Check for Badges (example: Beginner badge for > 100 points)
  if (newTotalPoints >= 100) {
    await supabase.from('earned_pharmacy_badges').insert({
      user_id: user.id,
      badge_id: 'beginner_pharmacist',
    }).select().maybeSingle(); // Ignore if already exists (constraint will just fail or handle it)
  }

  revalidatePath('/pharmacy-dashboard/academy');

  return {
    pointsAwarded,
    newTotalPoints,
    newLevel,
    newStreak,
  };
}

export async function getRandomQuizQuestions(limit = 5) {
  const supabase = await getSupabase();
  
  // This is a naive random fetch. For large tables, use a random function in Postgres.
  const { data, error } = await supabase
    .from('quiz_questions')
    .select('*')
    .order('created_at', { ascending: false }) // Or just top N recent
    .limit(limit);

  if (error) throw error;
  
  // Parse options from string if needed
  return data.map(q => ({
    ...q,
    options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options
  }));
}

export async function awardPharmacyPoints(pharmacyId: string, points: number) {
  // Placeholder implementation to fix build error
  return { success: true };
}

export async function awardBadgeToPharmacy(pharmacyId: string, badgeId: string) {
  // Placeholder implementation to fix build error
  return { success: true };
}
