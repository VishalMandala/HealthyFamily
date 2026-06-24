import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();

    // Demo Mode bypass
    if (!process.env.RAZORPAY_KEY_SECRET) {
      console.warn("Razorpay key secret missing. Bypassing verification for DEMO MODE.");
      return NextResponse.json({ success: true, isDemo: true });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    
    // Create expected signature
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(razorpay_order_id + '|' + razorpay_payment_id);
    const expectedSignature = hmac.digest('hex');

    if (expectedSignature === razorpay_signature) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, error: 'Invalid signature' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Razorpay Verify Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
