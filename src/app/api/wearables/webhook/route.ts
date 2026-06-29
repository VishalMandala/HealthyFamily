import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Mock Webhook for Wearable Integrations (HealthKit / Google Fit)
export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const { provider, provider_user_id, metrics } = payload;
    
    // In a real integration, we'd verify a webhook signature from the provider here.

    if (!provider || !provider_user_id || !metrics) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. Resolve which patient profile this device belongs to
    const { data: connection } = await supabaseAdmin
      .from('device_connections')
      .select('profile_id')
      .eq('provider', provider)
      .eq('provider_user_id', provider_user_id)
      .single();

    if (!connection) {
      return NextResponse.json({ error: 'Device connection not found' }, { status: 404 });
    }

    const profileId = connection.profile_id;
    const today = new Date().toISOString().split('T')[0];

    // 2. Upsert daily metrics
    const { error: upsertError } = await supabaseAdmin
      .from('fitness_daily')
      .upsert({
        profile_id: profileId,
        date: today,
        steps: metrics.steps,
        calories_burned: metrics.calories_burned,
        active_minutes: metrics.active_minutes,
        avg_heart_rate: metrics.avg_heart_rate,
        source: provider
      }, { onConflict: 'profile_id, date' });

    if (upsertError) {
      console.error('Error saving metrics:', upsertError);
      return NextResponse.json({ error: 'Failed to save metrics' }, { status: 500 });
    }
    
    // Update last synced at
    await supabaseAdmin
      .from('device_connections')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('profile_id', profileId)
      .eq('provider', provider);

    // 3. Check for Gamification XP
    let xpToAward = 0;
    if (metrics.steps && metrics.steps >= 10000) {
      xpToAward += 50; // Award 50 XP for hitting 10k steps
    }
    if (metrics.active_minutes && metrics.active_minutes >= 30) {
      xpToAward += 50; // Award 50 XP for 30 active minutes
    }

    if (xpToAward > 0) {
      const { data: profile } = await supabaseAdmin
        .from('patient_profiles')
        .select('xp')
        .eq('id', profileId)
        .single();
        
      if (profile) {
        await supabaseAdmin
          .from('patient_profiles')
          .update({ xp: profile.xp + xpToAward })
          .eq('id', profileId);
      }
    }

    return NextResponse.json({ success: true });

  } catch (err: any) {
    console.error('Webhook error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
