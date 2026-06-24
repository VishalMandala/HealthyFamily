'use server';

import { createClient } from '@supabase/supabase-js';
import { verifyAdminAccess } from '@/app/actions/admin';

// Using the service role key to bypass RLS for administrative actions
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getPlatformHospitals() {
  await verifyAdminAccess();
  
  const { data, error } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching platform hospitals:', error);
    throw new Error('Failed to fetch platform hospitals');
  }

  return data;
}

export async function createPlatformHospital(hospitalData: any) {
  await verifyAdminAccess();
  
  // Platform hospitals technically shouldn't belong to a specific family,
  // but the schema requires family_id. We fetch the first available family_id
  // to serve as a "System Owner" for the hospital, bypassing the DB constraint.
  const { data: family } = await supabaseAdmin
    .from('families')
    .select('id')
    .limit(1)
    .single();

  if (!family) {
    throw new Error('No families exist to own this platform hospital');
  }

  const { data, error } = await supabaseAdmin
    .from('hospitals')
    .insert([{
      ...hospitalData,
      family_id: family.id
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating platform hospital:', error);
    throw new Error('Failed to create platform hospital');
  }

  return data;
}

export async function updatePlatformHospital(id: string, hospitalData: any) {
  await verifyAdminAccess();
  
  const { data, error } = await supabaseAdmin
    .from('hospitals')
    .update(hospitalData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating platform hospital:', error);
    throw new Error('Failed to update platform hospital');
  }

  return data;
}

export async function deletePlatformHospital(id: string) {
  await verifyAdminAccess();
  
  const { error } = await supabaseAdmin
    .from('hospitals')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting platform hospital:', error);
    throw new Error('Failed to delete platform hospital');
  }

  return { success: true };
}
