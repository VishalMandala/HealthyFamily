import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// We need a service role client to bypass RLS to create a family and assign the owner
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const { familyName, userId } = await request.json();

    if (!familyName || !userId) {
      return NextResponse.json({ error: 'Missing family name or user ID' }, { status: 400 });
    }

    // 0. Ensure user exists in public.users to satisfy foreign key constraint
    // Sometimes the auth trigger fails to run or the user was created before it existed
    const { data: authData } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (authData?.user) {
      const email = authData.user.email;
      const fullName = authData.user.user_metadata?.full_name || email?.split('@')[0] || 'User';
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || 'User';
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Unknown';
      
      const { error: upsertError } = await supabaseAdmin.from('users').upsert({
        id: userId,
        email: email,
        first_name: firstName,
        last_name: lastName,
        avatar_url: authData.user.user_metadata?.avatar_url
      }, { onConflict: 'id' });

      if (upsertError) {
        console.error("UPSERT ERROR:", upsertError);
        return NextResponse.json({ error: 'Failed to sync user profile: ' + upsertError.message }, { status: 500 });
      }
    } else {
      console.error("AUTH DATA NOT FOUND FOR USER ID:", userId);
    }

    // 1. Generate Invite Code
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    // 2. Insert into families table
    const { data: family, error: familyError } = await supabaseAdmin
      .from('families')
      .insert({
        name: familyName,
        description: familyName === 'Personal Space' ? 'Your private health workspace' : '',
        invite_code: inviteCode
      })
      .select()
      .single();

    if (familyError || !family) {
      console.error(familyError);
      return NextResponse.json({ error: 'Failed to create workspace' }, { status: 500 });
    }

    // 3. Insert into family_members as owner
    const { error: memberError } = await supabaseAdmin
      .from('family_members')
      .insert({
        family_id: family.id,
        user_id: userId,
        role: 'owner',
        status: 'active'
      });

    if (memberError) {
      console.error(memberError);
      // Rollback family creation if member insertion fails
      await supabaseAdmin.from('families').delete().eq('id', family.id);
      return NextResponse.json({ error: 'Failed to assign owner role' }, { status: 500 });
    }

    return NextResponse.json({ success: true, family });

  } catch (error: any) {
    console.error("Create Family API Error:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
