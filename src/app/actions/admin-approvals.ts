'use client';

import { createClient } from '@/lib/supabase/client';

export async function getPendingApprovals() {
  const supabase = createClient();

  const [doctorsResponse, pharmaciesResponse] = await Promise.all([
    supabase
      .from('doctors')
      .select('id, name, specialization, qualification, phone, email, created_at, verification_status')
      .eq('verification_status', 'pending')
      .order('created_at', { ascending: false }),
    
    supabase
      .from('pharmacies')
      .select('id, name, address_line1, city, state, contact_number, created_at, verification_status, verification_documents')
      .eq('verification_status', 'pending')
      .order('created_at', { ascending: false })
  ]);

  if (doctorsResponse.error) throw doctorsResponse.error;
  if (pharmaciesResponse.error) throw pharmaciesResponse.error;

  return {
    doctors: doctorsResponse.data || [],
    pharmacies: pharmaciesResponse.data || [],
  };
}

export async function updateEntityVerificationStatus(
  entityType: 'doctor' | 'pharmacy',
  entityId: string,
  newStatus: 'approved' | 'rejected'
) {
  const supabase = createClient();
  const table = entityType === 'doctor' ? 'doctors' : 'pharmacies';

  const { data, error } = await supabase
    .from(table)
    .update({ verification_status: newStatus })
    .eq('id', entityId)
    .select();

  if (error) {
    throw error;
  }

  return { success: true, data };
}
