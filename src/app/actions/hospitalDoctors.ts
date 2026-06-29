'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function getHospitalDoctors(hospitalId: string) {
  const supabase = await createClient();

  // Fetch doctors linked to this hospital
  const { data, error } = await supabase
    .from('doctor_hospitals')
    .select(`
      id,
      department,
      is_primary,
      created_at,
      doctor:doctors (
        id,
        name,
        specialization,
        email,
        phone,
        avatar_url
      )
    `)
    .eq('hospital_id', hospitalId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching hospital doctors:', error);
    return [];
  }

  return data;
}

export async function addDoctorToHospital(
  hospitalId: string, 
  data: {
    name: string;
    email: string;
    specialization: string;
    department: string;
  }
) {
  const supabase = await createClient();

  // 1. Check if doctor already exists by email
  const { data: existingDoctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('email', data.email)
    .single();

  let doctorId = existingDoctor?.id;

  // 2. If not exists, create a new doctor record
  if (!doctorId) {
    const { data: newDoctor, error: createError } = await supabase
      .from('doctors')
      .insert({
        name: data.name,
        email: data.email,
        specialization: data.specialization,
        // Since it's a global platform doctor, family_id is null.
      })
      .select('id')
      .single();

    if (createError) {
      console.error('Error creating doctor:', createError);
      return { success: false, error: 'Failed to create doctor record.' };
    }
    
    doctorId = newDoctor.id;
  }

  // 3. Link doctor to hospital
  const { error: linkError } = await supabase
    .from('doctor_hospitals')
    .insert({
      doctor_id: doctorId,
      hospital_id: hospitalId,
      department: data.department
    });

  // Ignore unique constraint errors if already linked
  if (linkError && linkError.code !== '23505') {
    console.error('Error linking doctor to hospital:', linkError);
    return { success: false, error: 'Failed to link doctor to hospital.' };
  }

  revalidatePath('/hospital-dashboard/doctors');
  return { success: true };
}
