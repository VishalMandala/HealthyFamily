import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const supabase = await createClient();

    // In a real implementation:
    // 1. Verify webhook signature (e.g. Terra-Signature header)
    // 2. Parse payload type (daily, sleep, workout, body)
    // 3. Upsert into appropriate supabase table

    // Example handling for daily summary
    if (payload.type === 'daily') {
      const { user_id, data } = payload;
      
      // Find profile associated with this external user_id
      const { data: connection } = await supabase
        .from('device_connections')
        .select('profile_id, provider')
        .eq('provider_user_id', user_id)
        .single();

      if (connection) {
        // Upsert daily metrics
        await supabase.from('fitness_daily').upsert({
          profile_id: connection.profile_id,
          date: new Date().toISOString().split('T')[0],
          steps: data.distance_data.steps,
          calories_burned: data.calories_data.net_activity_calories,
          active_minutes: data.active_durations_data.activity_seconds / 60,
          source: connection.provider
        }, { onConflict: 'profile_id, date' });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
