import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { abha_number } = await req.json();

    if (!abha_number || abha_number.length < 14) {
      return NextResponse.json({ error: 'Invalid ABHA Number' }, { status: 400 });
    }

    // Mock sending OTP via ABDM Gateway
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
