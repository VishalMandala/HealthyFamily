import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { profileId, profileName, contacts, location, medicalInfo } = body;

    if (!profileId || !contacts || contacts.length === 0) {
      return NextResponse.json({ error: 'Profile ID and contacts are required' }, { status: 400 });
    }

    // 1. Construct the Emergency Message Payload
    const locationLink = location 
      ? `https://maps.google.com/?q=${location.latitude},${location.longitude}`
      : 'Location unavailable - User may have disabled GPS';

    const bloodGroupText = medicalInfo?.bloodGroup ? `Blood Group: ${medicalInfo.bloodGroup}` : '';
    const allergiesText = medicalInfo?.allergies?.length > 0 ? `Allergies: ${medicalInfo.allergies.join(', ')}` : '';
    const conditionsText = medicalInfo?.conditions?.length > 0 ? `Conditions: ${medicalInfo.conditions.join(', ')}` : '';

    const messageTemplate = `
🚨 EMERGENCY SOS ALERT 🚨

${profileName} has triggered an SOS alert and needs immediate assistance!

📍 LOCATION: 
${locationLink}

🩸 MEDICAL PROFILE:
${[bloodGroupText, allergiesText, conditionsText].filter(Boolean).join('\n')}

⚠️ ACTION REQUIRED:
Please call ${profileName.split(' ')[0]} immediately. If unreachable, dispatch emergency services to the location above.
`.trim();

    console.log(`[EMERGENCY API] SOS triggered for ${profileName}`);
    console.log(`[EMERGENCY API] Message Payload:\n${messageTemplate}`);
    
    // Simulate API Delay for dispatching to external services (Twilio, WhatsApp Business)
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate Dual-Channel Dispatch Results
    const dispatchedTo: any[] = [];
    contacts.forEach((c: any) => {
      dispatchedTo.push({
        name: c.name,
        phone: c.phone,
        status: 'delivered',
        channel: 'sms'
      });
      dispatchedTo.push({
        name: c.name,
        phone: c.phone,
        status: 'delivered',
        channel: 'whatsapp'
      });
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Emergency alerts dispatched successfully',
      dispatched: dispatchedTo,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Emergency SOS Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

