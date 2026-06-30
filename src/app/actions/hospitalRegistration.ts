'use server';

import { createClient } from '@/lib/supabase/server';

export async function completeHospitalRegistration(data: any) {
  const supabase = await createClient();
  
  // 1. Create Hospital Record
  const { data: hospital, error: hospitalError } = await supabase
    .from('hospitals')
    .insert({
      name: data.name,
      type: 'hospital',
      phone: data.phone,
      email: data.email,
      address_line1: data.address_line1,
      address_line2: data.address_line2,
      city: data.city,
      state: data.state,
      postal_code: data.postal_code,
      verification_documents: data.verification_documents || [],
    })
    .select('id')
    .single();
    
  if (hospitalError || !hospital) {
    throw new Error(hospitalError?.message || 'Failed to create hospital record');
  }

  // 2. Link User as Hospital Admin
  const { error: adminError } = await supabase
    .from('hospital_admins')
    .insert({
      hospital_id: hospital.id,
      auth_user_id: data.auth_user_id,
      role: 'admin'
    });

  if (adminError) {
    throw new Error(adminError.message);
  }
  
  return { success: true };
}
