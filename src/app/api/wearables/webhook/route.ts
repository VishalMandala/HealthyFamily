import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize a Supabase client with the service role key since this is a webhook
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('terra-signature');
    if (!signature) {
      return NextResponse.json({ error: 'Missing signature' }, { status: 401 });
    }

    // In a full production implementation, verify the HMAC signature here
    // using process.env.TERRA_WEBHOOK_SECRET

    const body = await req.json();
    const { type, user, data } = body;

    if (!user || !user.reference_id) {
      return NextResponse.json({ error: 'Invalid user data' }, { status: 400 });
    }

    const profileId = user.reference_id;
    const provider = user.provider;

    console.log(`[TERRA WEBHOOK] Received ${type} event for profile ${profileId}`);

    switch (type) {
      case 'auth_success':
        // User successfully authenticated a wearable device
        const { error: authError } = await supabase
          .from('device_connections')
          .upsert({
            profile_id: profileId,
            provider: provider.toLowerCase(),
            provider_user_id: user.user_id,
            status: 'active',
            metadata: { connected_via: 'terra', terra_user_id: user.user_id },
            updated_at: new Date().toISOString()
          }, { onConflict: 'profile_id, provider' });

        if (authError) {
          console.error('Failed to upsert device connection:', authError);
          return NextResponse.json({ error: 'Database error' }, { status: 500 });
        }
        break;

      case 'daily':
        if (!data || !Array.isArray(data)) break;
        
        for (const item of data) {
          const dateStr = item.metadata?.start_time?.split('T')[0];
          if (!dateStr) continue;

          await supabase.from('fitness_daily').upsert({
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
          }, { onConflict: 'profile_id, date' });
        }
        
        await updateConnectionSync(profileId, provider.toLowerCase());
        break;

      case 'sleep':
        if (!data || !Array.isArray(data)) break;

        for (const item of data) {
          const dateStr = item.metadata?.start_time?.split('T')[0];
          if (!dateStr) continue;

          const durationMins = item.sleep_durations_data?.asleep?.duration_asleep_state_seconds 
            ? Math.floor(item.sleep_durations_data.asleep.duration_asleep_state_seconds / 60) 
            : 0;

          await supabase.from('sleep_sessions').insert({
            profile_id: profileId,
            date: dateStr,
            start_time: item.metadata?.start_time,
            end_time: item.metadata?.end_time,
            duration_minutes: durationMins,
            deep_minutes: Math.floor((item.sleep_durations_data?.sleep_stages?.deep_sleep_duration_seconds || 0) / 60),
            light_minutes: Math.floor((item.sleep_durations_data?.sleep_stages?.light_sleep_duration_seconds || 0) / 60),
            rem_minutes: Math.floor((item.sleep_durations_data?.sleep_stages?.rem_sleep_duration_seconds || 0) / 60),
            awake_minutes: Math.floor((item.sleep_durations_data?.awake?.duration_awake_state_seconds || 0) / 60),
            sleep_score: item.readiness_data?.readiness || item.sleep_durations_data?.sleep_efficiency ? Math.floor(item.sleep_durations_data.sleep_efficiency * 100) : null,
            source: provider.toLowerCase(),
          });
        }

        await updateConnectionSync(profileId, provider.toLowerCase());
        break;

      case 'activity':
        if (!data || !Array.isArray(data)) break;

        for (const item of data) {
          const dateStr = item.metadata?.start_time?.split('T')[0];
          if (!dateStr) continue;

          let activityType = 'other';
          const tType = item.metadata?.type?.toString().toLowerCase() || '';
          if (tType.includes('run')) activityType = 'running';
          else if (tType.includes('cycl') || tType.includes('bike')) activityType = 'cycling';
          else if (tType.includes('swim')) activityType = 'swimming';
          else if (tType.includes('weight') || tType.includes('strength')) activityType = 'strength';
          else if (tType.includes('yoga')) activityType = 'yoga';
          else if (tType.includes('walk')) activityType = 'walking';
          else if (tType.includes('hik')) activityType = 'hiking';

          await supabase.from('workout_sessions').insert({
            profile_id: profileId,
            date: dateStr,
            activity_type: activityType,
            duration_minutes: Math.floor((item.active_durations_data?.activity_seconds || 0) / 60),
            calories: item.calories_data?.net_activity_calories || 0,
            avg_heart_rate: item.heart_rate_data?.summary?.avg_hr_bpm || null,
            max_heart_rate: item.heart_rate_data?.summary?.max_hr_bpm || null,
            distance_meters: item.distance_data?.distance_meters || null,
            source: provider.toLowerCase(),
          });
        }
        break;

      case 'body':
        if (!data || !Array.isArray(data)) break;

        for (const item of data) {
          const dateStr = item.metadata?.start_time?.split('T')[0];
          if (!dateStr) continue;

          await supabase.from('body_metrics').upsert({
            profile_id: profileId,
            date: dateStr,
            weight_kg: item.measurements_data?.weight_kg || null,
            body_fat_pct: item.measurements_data?.body_fat_percentage || null,
            bmi: item.measurements_data?.bmi || null,
            muscle_mass_kg: item.measurements_data?.muscle_mass_kg || null,
            source: provider.toLowerCase(),
            updated_at: new Date().toISOString()
          }, { onConflict: 'profile_id, date' });
        }
        break;

      default:
        console.log(`[TERRA WEBHOOK] Unhandled event type: ${type}`);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Terra Webhook Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function updateConnectionSync(profileId: string, provider: string) {
  try {
    await supabase
      .from('device_connections')
      .update({ last_synced_at: new Date().toISOString() })
      .match({ profile_id: profileId, provider: provider });
  } catch (err) {
    console.error('Failed to update connection sync time:', err);
  }
}
