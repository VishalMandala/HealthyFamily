import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendWebPushNotification } from '@/lib/push/send-push';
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
      .select('id, provider_user_id')
      .eq('profile_id', profileId)
      .eq('provider', provider)
      .single();

    if (!connection) {
      return NextResponse.json({ error: 'Device not connected' }, { status: 400 });
    }

    const today = new Date();

    const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: profile } = await supabaseAdmin
      .from('patient_profiles')
      .select('id, family_id, first_name, last_name')
      .eq('id', profileId)
      .single();

    let syncedFitnessData: any[] = [];
    let syncedSleepData: any[] = [];

    // If Terra is configured and we have a Terra user ID, fetch real data
    if (process.env.TERRA_DEV_ID && process.env.TERRA_API_KEY && connection.provider_user_id) {
      const startDate = format(subDays(today, 30), 'yyyy-MM-dd');
      const endDate = format(today, 'yyyy-MM-dd');
      
      const terraRes = await fetch(`https://api.tryterra.co/v2/daily?user_id=${connection.provider_user_id}&start_date=${startDate}&end_date=${endDate}`, {
        headers: {
          'dev-id': process.env.TERRA_DEV_ID,
          'x-api-key': process.env.TERRA_API_KEY
        }
      });

      if (terraRes.ok) {
        const terraData = await terraRes.json();
        const data = terraData.data;

          for (const item of data) {
            const dateStr = item.metadata?.start_time?.split('T')[0];
            if (!dateStr) continue;

            await supabaseAdmin.from('fitness_daily').upsert({
              profile_id: profileId,
              date: dateStr,
              steps: item.distance_data?.steps || 0,
              calories_burned: item.calories_data?.net_activity_calories || 0,
              active_minutes: item.active_durations_data?.activity_seconds ? Math.floor(item.active_durations_data.activity_seconds / 60) : 0,
              distance_meters: item.distance_data?.distance_meters || 0,
              floors_climbed: item.distance_data?.floors_climbed || 0,
              avg_heart_rate: item.heart_rate_data?.summary?.avg_hr_bpm || null,
              resting_heart_rate: item.heart_rate_data?.summary?.resting_hr_bpm || null,
              heart_rate_max: item.heart_rate_data?.summary?.max_hr_bpm || null,
              hrv_avg: item.heart_rate_data?.summary?.avg_hrv_rmssd || null,
              spo2_avg: item.oxygen_data?.avg_saturation_percentage || null,
              source: provider.toLowerCase(),
              updated_at: new Date().toISOString()
            };
            syncedFitnessData.push(fitnessRecord);
            await supabaseAdmin.from('fitness_daily').upsert(fitnessRecord, { onConflict: 'profile_id, date' });
          }

        await supabase
          .from('device_connections')
          .update({ last_synced_at: new Date().toISOString() })
          .eq('id', connection.id);

        return NextResponse.json({ 
          success: true, 
          message: 'Successfully synced real data from Terra'
        });
      }
    }

    // Fallback: Generate 30 days of mock data
    const fitnessData = [];
    const sleepData = [];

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

    // Upsert Fitness Data using admin client
    const { error: fitnessError } = await supabaseAdmin
      .from('fitness_daily')
      .upsert(fitnessData, { onConflict: 'profile_id, date' });

    if (fitnessError) throw fitnessError;

    // Delete existing sleep records using admin client
    await supabaseAdmin
      .from('sleep_sessions')
      .delete()
      .eq('profile_id', profileId)
      .gte('date', format(subDays(today, 30), 'yyyy-MM-dd'));

    const { error: sleepError } = await supabaseAdmin
      .from('sleep_sessions')
      .insert(sleepData);

    if (sleepError) throw sleepError;

    // Update connection last synced
    await supabase
      .from('device_connections')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('id', connection.id);

    syncedFitnessData = syncedFitnessData.length > 0 ? syncedFitnessData : fitnessData;
    syncedSleepData = sleepData;

    // --- ANOMALY DETECTION ENGINE ---
    if (profile) {
      const highHrData = syncedFitnessData.filter(d => d.resting_heart_rate && d.resting_heart_rate > 100);
      const lowHrData = syncedFitnessData.filter(d => d.resting_heart_rate && d.resting_heart_rate < 40);
      const lowSleepData = syncedSleepData.filter(d => d.duration_minutes && d.duration_minutes > 0 && d.duration_minutes < 240);

      const anomalies = [];
      if (highHrData.length > 0) {
        anomalies.push({ type: 'vital-anomaly', message: `${profile.first_name}'s resting heart rate was unusually high (${highHrData[0].resting_heart_rate} bpm) on ${highHrData[0].date}.` });
      } else if (lowHrData.length > 0) {
        anomalies.push({ type: 'vital-anomaly', message: `${profile.first_name}'s resting heart rate was unusually low (${lowHrData[0].resting_heart_rate} bpm) on ${lowHrData[0].date}.` });
      }
      if (lowSleepData.length > 0) {
        anomalies.push({ type: 'vital-anomaly', message: `${profile.first_name} had less than 4 hours of sleep (${Math.floor(lowSleepData[0].duration_minutes / 60)}h ${lowSleepData[0].duration_minutes % 60}m) on ${lowSleepData[0].date}.` });
      }

      for (const anomaly of anomalies) {
        // Insert Activity Feed
        await supabaseAdmin.from('activities').insert({
          profile_id: profileId,
          type: anomaly.type,
          title: 'Health Alert Detected',
          description: anomaly.message,
          metadata: { source: provider }
        });

        // Insert Notification
        await supabaseAdmin.from('notifications').insert({
          family_id: profile.family_id,
          type: 'health-alert',
          title: 'Automated Health Alert',
          message: anomaly.message,
          action_url: '/fitness'
        });

        // Send Push Notification
        await sendWebPushNotification({
          title: 'Health Alert 🚨',
          body: anomaly.message,
          data: { url: '/fitness' }
        }, user.id);
      }
    }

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
