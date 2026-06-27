import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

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

    // Attempt to get API keys from Platform Settings using Service Role
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    const { data: settingsData } = await supabaseAdmin
      .from('platform_settings')
      .select('key, value')
      .in('key', ['terra_dev_id', 'terra_api_key']);
      
    let devId = process.env.TERRA_DEV_ID;
    let apiKey = process.env.TERRA_API_KEY;
    
    settingsData?.forEach(s => {
      if (s.key === 'terra_dev_id' && s.value) devId = s.value;
      if (s.key === 'terra_api_key' && s.value) apiKey = s.value;
    });

    if (!devId || !apiKey) {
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
        mock: true,
        message: `Successfully connected ${provider}`,
        connection: data
      });
    }

    // Call Terra API to generate a widget session
    const response = await fetch('https://api.tryterra.co/v2/auth/generateWidgetSession', {
      method: 'POST',
      headers: {
        'dev-id': devId,
        'x-api-key': apiKey,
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
