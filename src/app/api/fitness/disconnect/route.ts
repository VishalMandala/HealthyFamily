import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { profileId, provider } = await request.json();

    // In a real implementation:
    // 1. Call Terra/Vital API to deauthenticate the user for this provider
    // 2. Update device_connections table status to 'disconnected'
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Disconnect Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
