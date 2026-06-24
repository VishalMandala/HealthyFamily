import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { profileId, provider } = await req.json();

    if (!profileId || !provider) {
      return NextResponse.json({ error: 'Profile ID and Provider are required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Upsert the device connection
    const { data, error } = await supabase
      .from('device_connections')
      .upsert({ 
        profile_id: profileId,
        provider: provider,
        status: 'active',
        metadata: { connected_via: 'mock_oauth', timestamp: new Date().toISOString() },
        updated_at: new Date().toISOString()
      }, { onConflict: 'profile_id, provider' })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ 
      success: true, 
      message: `Successfully connected ${provider}`,
      connection: data
    });
  } catch (error: any) {
    console.error('Wearables Connect Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
