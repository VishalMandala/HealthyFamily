'use server';

import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function completePharmacyRegistration(pharmacyData: any, authUserId: string, staffName: string) {
  // 1. Create the Pharmacy
  const { data: pharmacy, error: pharmacyError } = await supabaseAdmin
    .from('pharmacies')
    .insert({
      name: pharmacyData.name,
      address: pharmacyData.address,
      contact_number: pharmacyData.contact_number,
      verification_documents: pharmacyData.verification_documents || [],
      is_active: false // Requires admin approval
    })
    .select()
    .single();

  if (pharmacyError || !pharmacy) {
    console.error('Pharmacy creation error:', pharmacyError);
    throw new Error(pharmacyError?.message || 'Failed to create pharmacy');
  }

  console.log("Attempting to insert pharmacy_staff with user_id:", authUserId, "and pharmacy_id:", pharmacy.id);

  // 2. Link the registering user as staff/admin for this pharmacy
  const { data: staff, error: staffError } = await supabaseAdmin
    .from('pharmacy_staff')
    .insert({
      pharmacy_id: pharmacy.id,
      user_id: authUserId,
      role: 'pharmacist' // Default role for the creator
    })
    .select()
    .single();

  if (staffError) {
    console.error('Pharmacy staff link error:', staffError);
    throw new Error(staffError.message);
  }

  return { pharmacy, staff };
}
