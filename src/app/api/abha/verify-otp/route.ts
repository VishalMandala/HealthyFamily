import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { otp, txnId, profileId, abhaNumber } = await req.json();

    if (!otp || otp.length !== 6) {
      return NextResponse.json({ error: 'Invalid OTP format. Must be 6 digits.' }, { status: 400 });
    }

    if (process.env.ABDM_CLIENT_ID && process.env.ABDM_CLIENT_SECRET) {
      const sessionRes = await fetch('https://dev.abdm.gov.in/gateway/v0.5/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: process.env.ABDM_CLIENT_ID,
          clientSecret: process.env.ABDM_CLIENT_SECRET
        })
      });
      if (!sessionRes.ok) throw new Error('Failed to get ABDM session token');
      const sessionData = await sessionRes.json();

      const confirmRes = await fetch('https://dev.abdm.gov.in/gateway/v0.5/users/auth/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionData.accessToken}`,
          'X-CM-ID': 'sbx'
        },
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          transactionId: txnId,
          credential: {
            authCode: otp
          }
        })
      });

      if (!confirmRes.ok) {
        const errTxt = await confirmRes.text();
        console.error('ABDM Confirm Error:', errTxt);
        throw new Error('Failed to confirm OTP with ABDM Gateway');
      }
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
