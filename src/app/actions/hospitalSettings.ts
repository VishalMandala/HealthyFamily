'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function getHospitalProfile(hospitalId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('hospitals')
    .select('*')
    .eq('id', hospitalId)
    .single();

  if (error) {
    console.error('Error fetching hospital profile:', error);
    return null;
  }

  return data;
}

export async function updateHospitalProfile(
  hospitalId: string, 
  data: any
) {
  const supabase = await createClient();

  // Basic validation that user is admin of this hospital is handled by RLS, 
  // but we can also rely on the fact that only an admin reaches the dashboard page.
  
  // Format facilities string to array if needed (comma separated)
  let facilities = data.facilities || [];
  if (typeof facilities === 'string') {
    facilities = facilities.split(',').map((f: string) => f.trim()).filter(Boolean);
  }

  const updateData = {
    name: data.name,
    type: data.type,
    phone: data.phone,
    email: data.email,
    website: data.website,
    address_line1: data.address_line1,
    address_line2: data.address_line2,
    city: data.city,
    state: data.state,
    postal_code: data.postal_code,
    country: data.country || 'India',
    facilities: facilities,
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase
    .from('hospitals')
    .update(updateData)
    .eq('id', hospitalId);

  if (error) {
    console.error('Error updating hospital:', error);
    return { success: false, error: 'Failed to update hospital profile.' };
  }

  revalidatePath('/hospital-dashboard/settings');
  revalidatePath('/hospital-dashboard/dashboard');
  
  return { success: true };
}
