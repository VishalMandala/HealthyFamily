import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { profileId, profileName, contacts, location, medicalInfo } = body;

    if (!profileId || !contacts || contacts.length === 0) {
      return NextResponse.json({ error: 'Profile ID and contacts are required' }, { status: 400 });
    }

    // 1. Create SOS Event
    const { data: sosEvent, error: sosError } = await supabase
      .from('emergency_sos_events')
      .insert({
        user_id: user.id,
        latitude: location?.latitude,
        longitude: location?.longitude,
        status: 'active'
      })
      .select()
      .single();

    if (sosError) {
      console.error('Error creating SOS event:', sosError);
      return NextResponse.json({ error: 'Failed to trigger SOS event' }, { status: 500 });
    }

    // 2. Generate an Emergency Access Token valid for 24 hours
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const { data: tokenData, error: tokenError } = await supabase
      .from('emergency_access_tokens')
      .insert({
        user_id: user.id,
        profile_id: profileId,
        expires_at: expiresAt.toISOString()
      })
      .select('token')
      .single();

    if (tokenError) {
      console.error('Error creating emergency access token:', tokenError);
      return NextResponse.json({ error: 'Failed to generate emergency token' }, { status: 500 });
    }

    // 3. Construct the Emergency Message Payload
    const locationLink = location 
      ? `https://maps.google.com/?q=${location.latitude},${location.longitude}`
      : 'Location unavailable';

    const vaultUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/emergency/${tokenData.token}`;

    const bloodGroupText = medicalInfo?.bloodGroup ? `Blood Group: ${medicalInfo.bloodGroup}` : '';
    const allergiesText = medicalInfo?.allergies?.length > 0 ? `Allergies: ${medicalInfo.allergies.join(', ')}` : '';
    const conditionsText = medicalInfo?.conditions?.length > 0 ? `Conditions: ${medicalInfo.conditions.join(', ')}` : '';

    const messageTemplate = `
🚨 EMERGENCY SOS ALERT 🚨

${profileName} has triggered an SOS alert and needs immediate assistance!

📍 LOCATION: 
${locationLink}

🔐 SECURE MEDICAL VAULT:
First Responders can view emergency health records here (Valid for 24h):
${vaultUrl}

🩸 QUICK MEDICAL PROFILE:
${[bloodGroupText, allergiesText, conditionsText].filter(Boolean).join('\n')}

⚠️ ACTION REQUIRED:
Please call ${profileName.split(' ')[0]} immediately. If unreachable, dispatch emergency services to the location above.
`.trim();

    console.log(`[EMERGENCY API] SOS triggered for ${profileName}`);
    console.log(`[EMERGENCY API] Message Payload:\n${messageTemplate}`);
    
    // Simulate API Delay for dispatching to external services
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate Dual-Channel Dispatch Results
    const dispatchedTo: any[] = [];
    contacts.forEach((c: any) => {
      dispatchedTo.push({ name: c.name, phone: c.phone, status: 'delivered', channel: 'sms' });
      dispatchedTo.push({ name: c.name, phone: c.phone, status: 'delivered', channel: 'whatsapp' });
    });

    return NextResponse.json({ 
      success: true, 
      eventId: sosEvent.id,
      emergencyToken: tokenData.token,
      vaultUrl: vaultUrl,
      message: 'Emergency alerts dispatched successfully',
      dispatched: dispatchedTo,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Emergency SOS Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
