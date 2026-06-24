'use server';

import { createClient } from '@supabase/supabase-js';

export async function searchPlatformDoctors(query: string) {
  // Use the service role key to bypass RLS and search all registered doctors
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  
  if (!supabaseServiceKey) {
    console.warn("Missing SUPABASE_SERVICE_ROLE_KEY for global search");
    return [];
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  let dbQuery = supabase
    .from('doctors')
    .select('id, name, specialization, qualification, phone, email, avatar_url, city, state')
    .not('auth_user_id', 'is', null) // Only registered platform doctors
    .eq('verification_status', 'verified') // ONLY VERIFIED DOCTORS
    .limit(20);

  if (query.trim()) {
    const q = query.trim().toLowerCase();
    dbQuery = dbQuery.or(`name.ilike.%${q}%,specialization.ilike.%${q}%,city.ilike.%${q}%`);
  }

  const { data, error } = await dbQuery;

  if (error) {
    console.error('Error searching platform doctors:', error);
    return [];
  }

  return data;
}
