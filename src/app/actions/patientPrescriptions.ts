'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { encryptText } from '@/lib/encryption';

async function getAuthPatient() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    throw new Error('Not authenticated');
  }
  return { supabase, user: authData.user };
}

export async function getActivePharmacies() {
  try {
    const { supabase } = await getAuthPatient();
    const { data: pharmacies, error } = await supabase
      .from('pharmacies')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;
    return { success: true, pharmacies: pharmacies || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function forwardToPharmacy(data: {
  visitId: string;
  profileId: string;
  pharmacyId: string;
}) {
  try {
    const { supabase, user } = await getAuthPatient();

    // 1. Verify the patient profile belongs to the user's family
    const { data: profile, error: profileError } = await supabase
      .from('patient_profiles')
      .select('family_id, name')
      .eq('id', data.profileId)
      .single();

    if (profileError || !profile) throw new Error('Patient profile not found');

    const { data: familyMember, error: fmError } = await supabase
      .from('family_members')
      .select('id')
      .eq('user_id', user.id)
      .eq('family_id', profile.family_id)
      .single();

    if (fmError || !familyMember) throw new Error('Unauthorized');

    // 2. Fetch the visit details
    const { data: visit, error: visitError } = await supabase
      .from('visits')
      .select(`
        id, diagnosis, reason, prescriptions_given, doctor_id,
        doctors ( name )
      `)
      .eq('id', data.visitId)
      .single();

    if (visitError || !visit) throw new Error('Visit not found');

    if (!visit.prescriptions_given || visit.prescriptions_given.length === 0) {
      throw new Error('No prescriptions to forward for this visit');
    }

    // 3. Format notes for the pharmacist
    const medsText = visit.prescriptions_given.map((m: any) => 
      `${m.name} - ${m.dosage} - ${m.frequency}`
    ).join('\n');

    const doctorName = visit.doctors ? (Array.isArray(visit.doctors) ? visit.doctors[0]?.name : (visit.doctors as any).name) || 'Doctor' : 'Doctor';

    // 4. Create the pharmacy order
    const { error: orderError } = await supabase.from('pharmacy_orders').insert({
      patient_profile_id: data.profileId,
      doctor_id: visit.doctor_id,
      pharmacy_id: data.pharmacyId,
      visit_id: visit.id,
      status: 'sent_to_pharmacy',
      pharmacist_notes: encryptText(`Prescription from Dr. ${doctorName}\nDiagnosis: ${visit.diagnosis || visit.reason || 'N/A'}\n\nMedicines:\n${medsText}`)
    });

    if (orderError) throw orderError;

    revalidatePath('/dashboard/visits');
    
    return { success: true, pharmacyId: data.pharmacyId, patientName: profile.name };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
