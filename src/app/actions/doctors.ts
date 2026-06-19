'use server';

import { createClient } from '@supabase/supabase-js';

// Use the service role key to bypass RLS for fetching global doctors
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getGlobalDoctors() {
  const { data, error } = await supabaseAdmin
    .from('doctors')
    .select('*, doctor_hospitals(is_primary, hospitals(*))')
    .order('name');
    
  if (error) {
    console.error('Error fetching global doctors:', error);
    return [];
  }
  
  return data || [];
}
