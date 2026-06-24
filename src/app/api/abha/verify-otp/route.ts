import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { otp, txnId, profileId, abhaNumber } = await req.json();

    // Mock verification: any 6 digit OTP works for Sandbox
    if (!otp || otp.length !== 6) {
      return NextResponse.json({ error: 'Invalid OTP format. Use any 6 digits for testing.' }, { status: 400 });
    }

    // Initialize Supabase admin or service client to bypass RLS if needed, 
    // but here we can just use the user's authenticated client
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Update the profile to set ABHA linked = true
    const { error } = await supabase
      .from('patient_profiles')
      .update({ 
        abha_number: abhaNumber,
        is_abha_linked: true 
      })
      .eq('id', profileId);

    if (error) {
      throw error;
    }

    console.log(`[ABDM MOCK] ABHA Successfully Linked for Profile: ${profileId}`);

    return NextResponse.json({ 
      success: true, 
      message: 'ABHA successfully linked via ABDM Gateway'
    });
  } catch (error: any) {
    console.error('ABHA Verify OTP Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
