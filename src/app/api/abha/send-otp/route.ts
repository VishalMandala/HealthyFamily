import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { abha_number } = await req.json();

    if (!abha_number || abha_number.length < 14) {
      return NextResponse.json({ error: 'Invalid ABHA Number' }, { status: 400 });
    }

    if (process.env.ABDM_CLIENT_ID && process.env.ABDM_CLIENT_SECRET) {
      // 1. Get Gateway Session Token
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

      // 2. Init Auth
      const initRes = await fetch('https://dev.abdm.gov.in/gateway/v0.5/users/auth/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionData.accessToken}`,
          'X-CM-ID': 'sbx'
        },
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          query: {
            id: abha_number,
            purpose: 'LINK',
            authMode: 'MOBILE_OTP',
            requester: {
              type: 'HIP',
              id: process.env.ABDM_CLIENT_ID
            }
          }
        })
      });

      if (!initRes.ok) {
        const errTxt = await initRes.text();
        console.error('ABDM Init Error:', errTxt);
        throw new Error('Failed to initialize ABHA authentication');
      }

      // ABDM is async (returns 202 Accepted). Real M3 needs webhook at /v0.5/users/auth/on-init
      return NextResponse.json({
        success: true,
        message: 'OTP request initiated via ABDM Gateway.',
        isPending: true,
        txnId: `txn_${Date.now()}` // Mocking txnId for frontend flow
      });
    }

    // Mock fallback
    console.log(`[ABDM MOCK] Sending OTP to Aadhaar-linked mobile for ABHA: ${abha_number}`);

    return NextResponse.json({ 
      success: true, 
      message: 'OTP sent to linked mobile number',
      txnId: `txn_${Date.now()}` // ABDM usually returns a transaction ID for OTP verification
    });
  } catch (error: any) {
    console.error('ABHA Send OTP Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
