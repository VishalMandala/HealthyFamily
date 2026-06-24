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

export async function getOrCreateSystemFamily() {
  // Find a system family
  let { data: family } = await supabaseAdmin
    .from('families')
    .select('id')
    .eq('name', 'Platform Doctors System Family')
    .limit(1)
    .single();

  if (!family) {
    // Create it
    const { data: newFamily, error } = await supabaseAdmin
      .from('families')
      .insert({ name: 'Platform Doctors System Family', timezone: 'UTC' })
      .select('id')
      .single();
      
    if (error) {
      console.error("Failed to create system family:", error);
      // Fallback: just try to get ANY family
      const { data: anyFamily } = await supabaseAdmin.from('families').select('id').limit(1).single();
      return anyFamily?.id || null;
    }
    family = newFamily;
  }
  
  return family?.id;
}
