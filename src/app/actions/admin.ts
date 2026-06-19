'use server';

import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

// Using the service role key to bypass RLS for administrative actions
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Validates that the current user is an admin.
 */
async function verifyAdminAccess() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  // Check the is_admin flag in the public.users table
  const { data: userData, error } = await supabaseAdmin
    .from('users')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (error || !userData?.is_admin) {
    throw new Error('Unauthorized access');
  }

  return user;
}

export async function getPendingDoctors() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('doctors')
    .select('id, name, specialization, qualification, phone, email, city, state, medical_license_number, verification_status, created_at')
    .eq('verification_status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching pending doctors:', error);
    throw new Error('Failed to fetch pending doctors');
  }

  return data;
}

export async function verifyDoctor(doctorId: string, status: 'verified' | 'rejected') {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('doctors')
    .update({ verification_status: status })
    .eq('id', doctorId);

  if (error) {
    console.error(`Error updating doctor status to ${status}:`, error);
    throw new Error('Failed to update doctor verification status');
  }

  revalidatePath('/admin');
  revalidatePath('/doctors');
  return { success: true };
}
