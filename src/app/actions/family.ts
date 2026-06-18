'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function createFamilyInvite(familyId: string, role: string, email?: string) {
  const supabase = await createClient();

  // 1. Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Not authenticated');

  // 2. Generate a secure random token
  const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

  // 3. Insert invite
  const { data, error } = await supabase
    .from('family_invites')
    .insert({
      family_id: familyId,
      inviter_id: user.id,
      email: email || null,
      role: role,
      token: token,
      status: 'pending',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating invite:', error);
    throw new Error('Failed to create invite: ' + error.message);
  }

  revalidatePath('/family');
  return data;
}

export async function acceptFamilyInvite(token: string) {
  const supabase = await createClient();

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Not authenticated');

  // 1. Fetch the invite
  const { data: invite, error: inviteError } = await supabase
    .from('family_invites')
    .select('*')
    .eq('token', token)
    .eq('status', 'pending')
    .single();

  if (inviteError || !invite) throw new Error('Invalid or expired invite code');

  // 2. Add user to family
  const { error: memberError } = await supabase
    .from('family_members')
    .insert({
      family_id: invite.family_id,
      user_id: user.id,
      role: invite.role,
    });

  if (memberError) throw new Error('Failed to join family: ' + memberError.message);

  // 3. Mark invite as accepted
  await supabase
    .from('family_invites')
    .update({ status: 'accepted' })
    .eq('id', invite.id);

  revalidatePath('/family');
  return true;
}
