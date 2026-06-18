import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { profileId, provider } = await request.json();

    // In a real implementation:
    // 1. Call Terra/Vital API to generate a widget session URL
    // const response = await fetch('https://api.tryterra.co/v2/auth/generateWidgetSession', { ... })
    // const { url } = await response.json();
    
    // Mock response for now
    const mockWidgetUrl = `/fitness/devices?connected=${provider}`;

    return NextResponse.json({ url: mockWidgetUrl });
  } catch (error) {
    console.error('Connect Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
