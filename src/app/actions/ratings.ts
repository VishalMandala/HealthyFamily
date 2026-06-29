'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function submitRating(data: {
  patientProfileId: string;
  entityType: 'doctor' | 'pharmacy';
  doctorId?: string;
  pharmacyId?: string;
  rating: number;
  reviewText?: string;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  // Optional: verify the patientProfileId belongs to the user's family
  const { data: profileCheck } = await supabase
    .from('patient_profiles')
    .select('family_id')
    .eq('id', data.patientProfileId)
    .single();

  if (!profileCheck) {
    throw new Error('Profile not found');
  }

  // Fetch the user's family ID to ensure they are rating for a family member
  const { data: userData } = await supabase
    .from('users')
    .select('family_id')
    .eq('id', user.id)
    .single();

  if (userData?.family_id !== profileCheck.family_id) {
    throw new Error('Unauthorized profile');
  }

  const { error } = await supabase
    .from('ratings')
    .insert({
      patient_profile_id: data.patientProfileId,
      entity_type: data.entityType,
      doctor_id: data.doctorId,
      pharmacy_id: data.pharmacyId,
      rating: data.rating,
      review_text: data.reviewText || null
    });

  if (error) {
    console.error('Submit rating error:', error);
    throw new Error(error.message);
  }

  // Calculate new average and conditionally award "Top Rated" badge
  const { average, count } = await getEntityAverageRating(data.entityType, data.entityType === 'doctor' ? data.doctorId! : data.pharmacyId!);
  
  if (average > 4.0 && count > 1) {
    const table = data.entityType === 'doctor' ? 'doctors' : 'pharmacies';
    const id = data.entityType === 'doctor' ? data.doctorId : data.pharmacyId;
    
    await supabase
      .from(table)
      .update({ is_top_rated: true })
      .eq('id', id);
  }

  // Revalidate relevant paths
  if (data.entityType === 'doctor') {
    revalidatePath('/dashboard/visits');
    revalidatePath('/doctor-dashboard');
  } else {
    revalidatePath('/pharmacy/orders');
    revalidatePath('/pharmacy-dashboard');
  }

  return { success: true };
}

export async function getEntityRatings(entityType: 'doctor' | 'pharmacy', entityId: string) {
  const supabase = await createClient();
  
  const idColumn = entityType === 'doctor' ? 'doctor_id' : 'pharmacy_id';
  
  const { data, error } = await supabase
    .from('ratings')
    .select(`
      id, rating, review_text, created_at,
      patient_profiles ( name )
    `)
    .eq('entity_type', entityType)
    .eq(idColumn, entityId)
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error('Error fetching ratings:', error);
    return [];
  }
  
  return data;
}

export async function getEntityAverageRating(entityType: 'doctor' | 'pharmacy', entityId: string) {
  const supabase = await createClient();
  
  const idColumn = entityType === 'doctor' ? 'doctor_id' : 'pharmacy_id';
  
  // Custom RPC could be better here, but we can compute it if small, or use aggregate functions if Supabase supports it via select
  // Supabase postgrest doesn't easily support simple AVG() without a view/rpc, so we'll fetch just ratings
  const { data, error } = await supabase
    .from('ratings')
    .select('rating')
    .eq('entity_type', entityType)
    .eq(idColumn, entityId);
    
  if (error || !data || data.length === 0) {
    return { average: 0, count: 0 };
  }
  
  const sum = data.reduce((acc, row) => acc + row.rating, 0);
  return { 
    average: Number((sum / data.length).toFixed(1)), 
    count: data.length 
  };
}
