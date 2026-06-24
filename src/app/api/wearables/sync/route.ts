import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { subDays, format } from 'date-fns';

export async function POST(req: NextRequest) {
  try {
    const { profileId, provider } = await req.json();

    if (!profileId || !provider) {
      return NextResponse.json({ error: 'Profile ID and Provider are required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify connection exists
    const { data: connection } = await supabase
      .from('device_connections')
      .select('id')
      .eq('profile_id', profileId)
      .eq('provider', provider)
      .single();

    if (!connection) {
      return NextResponse.json({ error: 'Device not connected' }, { status: 400 });
    }

    // Generate 30 days of mock data
    const fitnessData = [];
    const sleepData = [];
    const today = new Date();

    for (let i = 0; i < 30; i++) {
      const date = format(subDays(today, i), 'yyyy-MM-dd');
      
      // Inject an anomaly 5 days ago (low sleep, high resting HR)
      const isAnomaly = i === 5;
      
      const baseSteps = isAnomaly ? 3000 : 7000 + Math.floor(Math.random() * 4000);
      const baseRHR = isAnomaly ? 85 : 60 + Math.floor(Math.random() * 8);
      const sleepDuration = isAnomaly ? 240 : 420 + Math.floor(Math.random() * 90); // minutes

      fitnessData.push({
        profile_id: profileId,
        date: date,
        steps: baseSteps,
        calories_burned: Math.floor(baseSteps * 0.04),
        active_minutes: isAnomaly ? 10 : 30 + Math.floor(Math.random() * 40),
        distance_meters: Math.floor(baseSteps * 0.76),
        avg_heart_rate: baseRHR + 10,
        resting_heart_rate: baseRHR,
        heart_rate_max: isAnomaly ? 140 : 110 + Math.floor(Math.random() * 30),
        hrv_avg: isAnomaly ? 30 : 50 + Math.floor(Math.random() * 20),
        source: provider
      });

      sleepData.push({
        profile_id: profileId,
        date: date,
        start_time: new Date(new Date(date).getTime() - 8 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(new Date(date).getTime() - (8 * 60 - sleepDuration) * 60 * 1000).toISOString(),
        duration_minutes: sleepDuration,
        deep_minutes: Math.floor(sleepDuration * 0.2),
        light_minutes: Math.floor(sleepDuration * 0.6),
        rem_minutes: Math.floor(sleepDuration * 0.2),
        sleep_score: isAnomaly ? 45 : 75 + Math.floor(Math.random() * 20),
        source: provider
      });
    }

    // Upsert Fitness Data
    const { error: fitnessError } = await supabase
      .from('fitness_daily')
      .upsert(fitnessData, { onConflict: 'profile_id, date' });

    if (fitnessError) throw fitnessError;

    // Upsert Sleep Data (assuming we don't have unique constraint, we can just insert or we delete existing 30 days first)
    // To be safe against duplicates, let's delete existing sleep records for this profile in the last 30 days
    await supabase
      .from('sleep_sessions')
      .delete()
      .eq('profile_id', profileId)
      .gte('date', format(subDays(today, 30), 'yyyy-MM-dd'));

    const { error: sleepError } = await supabase
      .from('sleep_sessions')
      .insert(sleepData);

    if (sleepError) throw sleepError;

    // Update connection last synced
    await supabase
      .from('device_connections')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('id', connection.id);

    console.log(`[WEARABLES MOCK] Synced 30 days of data for Profile: ${profileId}`);

    return NextResponse.json({ 
      success: true, 
      message: 'Successfully synced 30 days of data'
    });
  } catch (error: any) {
    console.error('Wearables Sync Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
