import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// We need a service role client to bypass RLS to lookup the invite code and admin email
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const { inviteCode, userId, userEmail } = await request.json();

    if (!inviteCode || !userId) {
      return NextResponse.json({ error: 'Missing invite code or user ID' }, { status: 400 });
    }

    // 1. Look up the family by invite code
    const { data: family } = await supabaseAdmin
      .from('families')
      .select('id, name')
      .eq('invite_code', inviteCode.toUpperCase())
      .single();

    if (!family) {
      return NextResponse.json({ error: 'Invalid invite code' }, { status: 404 });
    }

    // 2. Check if user is already a member or pending
    const { data: existingMember } = await supabaseAdmin
      .from('family_members')
      .select('status')
      .eq('family_id', family.id)
      .eq('user_id', userId)
      .single();

    if (existingMember) {
      if (existingMember.status === 'pending') {
        return NextResponse.json({ error: 'You already have a pending request for this family' }, { status: 400 });
      }
      return NextResponse.json({ error: 'You are already a member of this family' }, { status: 400 });
    }

    // 3. Insert as pending
    const { error: insertError } = await supabaseAdmin
      .from('family_members')
      .insert({
        family_id: family.id,
        user_id: userId,
        role: 'member',
        status: 'pending'
      });

    if (insertError) {
      console.error(insertError);
      return NextResponse.json({ error: 'Failed to request to join family' }, { status: 500 });
    }

    // 4. Find the Admin/Owner of the family to send an email notification
    const { data: admins } = await supabaseAdmin
      .from('family_members')
      .select('users(email)')
      .eq('family_id', family.id)
      .in('role', ['owner', 'admin']);

    if (admins && admins.length > 0) {
      const adminEmail = (admins[0].users as any).email;
      
      // Send Email Notification (Mock implementation for now)
      console.log(`[EMAIL SENT] To: ${adminEmail} | Subject: New Join Request for ${family.name} | Body: User ${userEmail} has requested to join your family. Please review their request in your Family Settings.`);
    }

    return NextResponse.json({ success: true, familyName: family.name });

  } catch (error: any) {
    console.error("Join API Error:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
