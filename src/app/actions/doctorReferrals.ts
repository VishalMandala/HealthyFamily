'use server';

import { createClient } from '@/lib/supabase/server';
import { getAuthDoctor } from './doctorDashboard';

export async function getReferrals() {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // Referrals made BY this doctor
    const { data: outgoing, error: outError } = await supabase
      .from('specialist_referrals')
      .select('*, specialist:specialist_id (name, specialty), patient:patient_id (email, raw_user_meta_data)')
      .eq('referring_doctor_id', doctor.id)
      .order('created_at', { ascending: false });

    if (outError) throw outError;

    // Referrals received BY this doctor
    const { data: incoming, error: inError } = await supabase
      .from('specialist_referrals')
      .select('*, referring_doctor:referring_doctor_id (name, specialty), patient:patient_id (email, raw_user_meta_data)')
      .eq('specialist_id', doctor.id)
      .order('created_at', { ascending: false });

    if (inError) throw inError;

    return { 
      success: true, 
      outgoing: outgoing || [], 
      incoming: incoming || [] 
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function createReferral(data: {
  specialistId: string;
  patientId: string;
  priority: 'routine' | 'urgent' | 'emergency';
  clinicalNotes: string;
}) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    const { error } = await supabase
      .from('specialist_referrals')
      .insert({
        referring_doctor_id: doctor.id,
        specialist_id: data.specialistId,
        patient_id: data.patientId,
        priority: data.priority,
        clinical_notes: data.clinicalNotes,
        status: 'pending'
      });

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateReferralStatus(referralId: string, status: 'accepted' | 'completed' | 'rejected') {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    const { error } = await supabase
      .from('specialist_referrals')
      .update({ status })
      .eq('id', referralId)
      .eq('specialist_id', doctor.id); // Only the specialist can update status

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
