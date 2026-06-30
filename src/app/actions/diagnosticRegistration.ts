'use server';

import { createClient } from '@/lib/supabase/server';

export async function completeDiagnosticRegistration(data: any) {
  const supabase = await createClient();
  
  const { error } = await supabase
    .from('diagnostic_centers')
    .insert({
      admin_user_id: data.auth_user_id,
      name: data.name,
      contact_phone: data.phone,
      contact_email: data.email,
      address_line1: data.address_line1,
      address_line2: data.address_line2,
      city: data.city,
      state: data.state,
      postal_code: data.postal_code,
      license_number: data.license_number,
      verification_documents: data.verification_documents || [],
      is_verified: false,
    });
    
  if (error) {
    throw new Error(error.message);
  }
  
  return { success: true };
}
