import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { profileId, provider } = await req.json();

    if (!profileId) {
      return NextResponse.json({ error: 'Profile ID is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!process.env.TERRA_DEV_ID || !process.env.TERRA_API_KEY) {
      console.warn('Terra credentials missing. Falling back to mock connection.');
      // Upsert the device connection
      const { data, error } = await supabase
        .from('device_connections')
        .upsert({ 
          profile_id: profileId,
          provider: provider || 'mock_provider',
          status: 'active',
          metadata: { connected_via: 'mock_oauth', timestamp: new Date().toISOString() },
          updated_at: new Date().toISOString()
        }, { onConflict: 'profile_id, provider' })
        .select()
        .single();

      if (error) throw error;

      return NextResponse.json({ 
        success: true, 
        message: `Successfully connected ${provider}`,
        connection: data
      });
    }

    // Call Terra API to generate a widget session
    const response = await fetch('https://api.tryterra.co/v2/auth/generateWidgetSession', {
      method: 'POST',
      headers: {
        'dev-id': process.env.TERRA_DEV_ID,
        'x-api-key': process.env.TERRA_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reference_id: profileId,
        providers: 'GARMIN,FITBIT,OURA,APPLE,GOOGLE,WITHINGS',
        language: 'en',
        auth_success_redirect_url: process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/fitness` : 'http://localhost:3000/fitness',
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Terra API Error:', errText);
      return NextResponse.json({ error: 'Failed to generate Terra widget session' }, { status: 500 });
    }

    const terraData = await response.json();

    return NextResponse.json({ 
      success: true, 
      url: terraData.url 
    });

  } catch (error: any) {
    console.error('Wearables Connect Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
