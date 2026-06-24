import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { profileId, profileName, contacts } = await req.json();

    if (!profileId || !contacts || contacts.length === 0) {
      return NextResponse.json({ error: 'Profile ID and contacts are required' }, { status: 400 });
    }

    // In a real app, we would:
    // 1. Get the actual user's GPS coordinates from the frontend
    // 2. Call Twilio API for SMS or WhatsApp Business API
    // 3. Log the emergency in the database

    console.log(`[EMERGENCY API] SOS triggered for ${profileName}`);
    console.log(`[EMERGENCY API] Dispatching alerts to ${contacts.length} contacts...`);
    
    // Simulate API Delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const dispatchedTo = contacts.map((c: any) => ({
      name: c.name,
      phone: c.phone,
      status: 'delivered',
      channel: 'whatsapp'
    }));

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
