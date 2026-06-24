'use server';

import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function completeDoctorRegistration(doctorData: any) {
  // Find or create the System Family
  let { data: family } = await supabaseAdmin
    .from('families')
    .select('id')
    .eq('name', 'Platform Doctors System Family')
    .limit(1)
    .single();

  if (!family) {
    const { data: newFamily } = await supabaseAdmin
      .from('families')
      .insert({ name: 'Platform Doctors System Family', timezone: 'UTC' })
      .select('id')
      .single();
    family = newFamily;
  }
  
  if (!family) {
    throw new Error('Could not establish system family for provider.');
  }

  // Insert the doctor using the service role key to bypass RLS
  const { data, error } = await supabaseAdmin
    .from('doctors')
    .insert({
      ...doctorData,
      family_id: family.id,
      verification_status: 'pending'
    })
    .select()
    .single();

  if (error) {
    console.error('Registration insertion error:', error);
    throw new Error(error.message);
  }

  return data;
}
