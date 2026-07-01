import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const trendSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    trendDetected: { type: Type.BOOLEAN, description: "Whether a statistically significant concerning or positive trend is detected" },
    insight: { type: Type.STRING, description: "The proactive insight message for the user" },
    alertLevel: { type: Type.STRING, description: "Level of alert: 'info', 'warning', 'critical'" }
  },
  required: ["trendDetected", "insight", "alertLevel"]
};

// Helper to resolve user_id for a patient profile in the family
async function findUserIdForProfile(supabaseAdmin: any, profileId: string) {
  const { data: profile } = await supabaseAdmin
    .from('patient_profiles')
    .select('family_id, first_name, last_name')
    .eq('id', profileId)
    .single();

  if (!profile) return null;

  const { data: members } = await supabaseAdmin
    .from('family_members')
    .select(`
      user_id,
      role,
      user:users (
        id,
        first_name,
        last_name
      )
    `)
    .eq('family_id', profile.family_id);

  if (!members || members.length === 0) return null;

  const match = members.find((m: any) => 
    m.user && 
    m.user.first_name?.toLowerCase() === profile.first_name?.toLowerCase() &&
    m.user.last_name?.toLowerCase() === profile.last_name?.toLowerCase()
  );

  if (match) return match.user_id;

  const owner = members.find((m: any) => m.role === 'owner') || members[0];
  return owner.user_id;
}

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const { provider, provider_user_id, metrics, alert_type } = payload;
    
    if (!provider || !provider_user_id) {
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

    // 2. Fetch Profile Family Info for notifications
    const { data: profile } = await supabaseAdmin
      .from('patient_profiles')
      .select('family_id, first_name, last_name, xp')
      .eq('id', profileId)
      .single();

    // 3. Check for Irregular Vitals & Webhook Alerts
    const isHighHeartRate = metrics?.avg_heart_rate && metrics.avg_heart_rate > 140;
    const isLowHeartRate = metrics?.avg_heart_rate && metrics.avg_heart_rate < 45;
    const triggeredAlert = alert_type || (isHighHeartRate ? 'irregular_heart_rate' : isLowHeartRate ? 'irregular_heart_rate' : null);

    if (triggeredAlert && profile) {
      const recipientUserId = await findUserIdForProfile(supabaseAdmin, profileId);
      
      if (recipientUserId) {
        // Insert alert into wearable_alerts
        await supabaseAdmin
          .from('wearable_alerts')
          .insert({
            user_id: recipientUserId,
            device_type: provider,
            alert_type: triggeredAlert,
            raw_data: payload,
            resolved: false
          });

        // Construct notification message
        let title = '🚨 Critical Vitals Alert';
        let message = `Irregular readings detected on ${profile.first_name}'s device.`;
        if (triggeredAlert === 'fall_detected') {
          title = '⚠️ Fall Detected';
          message = `Emergency: A fall was detected by ${profile.first_name}'s wearable.`;
        } else if (triggeredAlert === 'irregular_heart_rate') {
          title = '❤️ Irregular Vitals';
          message = `${profile.first_name}'s heart rate reached an irregular level: ${metrics.avg_heart_rate} bpm.`;
        }

        // Insert notification
        await supabaseAdmin
          .from('notifications')
          .insert({
            family_id: profile.family_id,
            type: 'critical',
            title,
            message,
            is_read: false,
            action_url: '/emergency'
          });
      }
    }

    // 4. Upsert daily metrics if they are provided
    if (metrics) {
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

      // Award Gamification XP
      let xpToAward = 0;
      if (metrics.steps && metrics.steps >= 10000) xpToAward += 50;
      if (metrics.active_minutes && metrics.active_minutes >= 30) xpToAward += 50;

      if (xpToAward > 0 && profile) {
        await supabaseAdmin
          .from('patient_profiles')
          .update({ xp: (profile.xp || 0) + xpToAward })
          .eq('id', profileId);
      }

      // Proactive AI Companion Trend Detection
      try {
        const { data: historicalData } = await supabaseAdmin
          .from('fitness_daily')
          .select('date, steps, active_minutes, avg_heart_rate, resting_heart_rate')
          .eq('profile_id', profileId)
          .order('date', { ascending: false })
          .limit(7);

        if (historicalData && historicalData.length >= 3) {
          const prompt = `
            You are the HealthyFamily Proactive AI Companion.
            Analyze the following recent fitness metrics for ${profile?.first_name || 'the patient'}.
            Look for concerning trends like a consistently elevating resting heart rate or sharply declining activity over several days.
            If a significant trend is found, provide a gentle, empathetic proactive insight and suggest a checkup or behavior change.
            Metrics (newest to oldest):
            ${JSON.stringify(historicalData, null, 2)}
          `;

          const aiResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
              responseMimeType: 'application/json',
              responseSchema: trendSchema,
              temperature: 0.1
            }
          });

          const insightResult = JSON.parse(aiResponse.text || '{}');
          if (insightResult.trendDetected && insightResult.insight) {
            const recipientUserId = await findUserIdForProfile(supabaseAdmin, profileId);
            if (recipientUserId) {
              await supabaseAdmin.from('notifications').insert({
                family_id: profile?.family_id,
                type: insightResult.alertLevel === 'critical' ? 'critical' : 'insight',
                title: '✨ AI Health Insight',
                message: insightResult.insight,
                is_read: false,
                action_url: '/intelligence'
              });
            }
          }
        }
      } catch (aiErr) {
        console.error('Proactive AI failed:', aiErr);
      }
    }

    return NextResponse.json({ success: true, alertTriggered: !!triggeredAlert });

  } catch (err: any) {
    console.error('Webhook error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

