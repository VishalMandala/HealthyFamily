'use server';

import { createClient } from '@/lib/supabase/server';

async function getAuthDoctor() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    throw new Error('Not authenticated');
  }

  const { data: doctor, error: docError } = await supabase
    .from('doctors')
    .select('*')
    .eq('auth_user_id', authData.user.id)
    .single();

  if (docError || !doctor) {
    throw new Error('Doctor profile not found');
  }

  return { supabase, user: authData.user, doctor };
}

export async function getDoctorDashboardStats() {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // Fetch Active Patients Count
    // To be accurate, we count patient_profiles connected via family_doctors
    const { data: fdData } = await supabase
      .from('family_doctors')
      .select('family_id')
      .eq('doctor_id', doctor.id)
      .eq('status', 'active');
      
    let patientsCount = 0;
    if (fdData && fdData.length > 0) {
      const familyIds = fdData.map(fd => fd.family_id);
      const { count } = await supabase
        .from('patient_profiles')
        .select('*', { count: 'exact', head: true })
        .in('family_id', familyIds);
      patientsCount = count || 0;
    }

    // Fetch Today's Appointments
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const { data: appointments } = await supabase
      .from('appointments')
      .select(`*, patient_profiles ( name )`)
      .eq('platform_doctor_id', doctor.id)
      .gte('date_time', startOfDay.toISOString())
      .lte('date_time', endOfDay.toISOString())
      .order('date_time', { ascending: true })
      .limit(5);

    // Calculate hours logged (completed appointments this week)
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const { data: completedApts } = await supabase
      .from('appointments')
      .select('id')
      .eq('platform_doctor_id', doctor.id)
      .eq('status', 'completed')
      .gte('date_time', startOfWeek.toISOString());
      
    const hoursLogged = completedApts ? (completedApts.length * 0.5) : 0; // Assuming 30m each
    
    return { 
      success: true, 
      doctor,
      patientsCount,
      todayVisits: appointments || [],
      hoursLogged,
      pendingReports: 0 // Mocked for now until report assignment is implemented
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAppointments() {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    
    const { data: aptData, error } = await supabase
      .from('appointments')
      .select(`*, patient_profiles ( id, name )`)
      .eq('platform_doctor_id', doctor.id)
      .order('date_time', { ascending: true });

    if (error) throw error;

    // Get patients that can be booked
    const { data: fdData } = await supabase
      .from('family_doctors')
      .select('family_id')
      .eq('doctor_id', doctor.id)
      .eq('status', 'active');

    let patients: any[] = [];
    if (fdData && fdData.length > 0) {
      const familyIds = fdData.map(fd => fd.family_id);
      const { data: patientData } = await supabase
        .from('patient_profiles')
        .select('id, name')
        .in('family_id', familyIds);
      patients = patientData || [];
    }

    return { success: true, doctor, appointments: aptData || [], patients };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function scheduleAppointment(data: { profileId: string, title: string, date: string, time: string, type: string }) {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    
    const startDateTime = new Date(`${data.date}T${data.time}`);
    const endDateTime = new Date(startDateTime.getTime() + 30 * 60 * 1000);

    const { error } = await supabase.from('appointments').insert({
      profile_id: data.profileId,
      title: data.title,
      type: data.type,
      status: 'scheduled',
      date_time: startDateTime.toISOString(),
      end_time: endDateTime.toISOString(),
      platform_doctor_id: doctor.id,
      doctor_name: doctor.name || 'Doctor',
    });

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function rescheduleAppointment(id: string, date: string, time: string) {
  try {
    const { supabase } = await getAuthDoctor();
    const startDateTime = new Date(`${date}T${time}`);
    const endDateTime = new Date(startDateTime.getTime() + 30 * 60 * 1000);

    const { error } = await supabase
      .from('appointments')
      .update({
        date_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        status: 'scheduled',
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateAppointmentStatus(id: string, status: string) {
  try {
    const { supabase } = await getAuthDoctor();
    const nextStatus = status === 'completed' ? 'scheduled' : 'completed';
    
    const { error } = await supabase
      .from('appointments')
      .update({ status: nextStatus })
      .eq('id', id);

    if (error) throw error;
    return { success: true, newStatus: nextStatus };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPatientConnections() {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    
    const { data: fdData, error } = await supabase
      .from('family_doctors')
      .select(`id, status, created_at, family_id, families ( id, name )`)
      .eq('doctor_id', doctor.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    let enriched = fdData || [];
    if (fdData && fdData.length > 0) {
      const familyIds = fdData.map(fd => fd.family_id);
      const { data: profiles } = await supabase
        .from('patient_profiles')
        .select('*')
        .in('family_id', familyIds);
        
      enriched = fdData.map(fd => ({
        ...fd,
        patients: profiles?.filter(p => p.family_id === fd.family_id) || []
      }));
    }

    return { success: true, connections: enriched };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateConnectionStatus(id: string, newStatus: 'active' | 'inactive') {
  try {
    const { supabase } = await getAuthDoctor();
    const { error } = await supabase.from('family_doctors').update({ status: newStatus }).eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getDoctorHospitals() {
  try {
    const { supabase, doctor, user } = await getAuthDoctor();

    let familyId = doctor.family_id;
    if (!familyId) {
      const { data: memberData } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();
      familyId = memberData?.family_id;
    }

    const { data: allHospitals } = await supabase.from('hospitals').select('*').order('name');
    const { data: linked } = await supabase
      .from('doctor_hospitals')
      .select('*, hospitals(*)')
      .eq('doctor_id', doctor.id);
      
    return { 
      success: true, 
      hospitals: allHospitals || [], 
      doctorHospitals: linked || [],
      doctorFamilyId: familyId
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function linkHospital(hospitalId: string, isFirst: boolean) {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    const { error } = await supabase.from('doctor_hospitals').insert({
      doctor_id: doctor.id,
      hospital_id: hospitalId,
      is_primary: isFirst
    });
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function setPrimaryHospital(linkId: string) {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    await supabase.from('doctor_hospitals').update({ is_primary: false }).eq('doctor_id', doctor.id);
    const { error } = await supabase.from('doctor_hospitals').update({ is_primary: true }).eq('id', linkId);
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function unlinkHospital(linkId: string) {
  try {
    const { supabase } = await getAuthDoctor();
    const { error } = await supabase.from('doctor_hospitals').delete().eq('id', linkId);
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function createAndLinkHospital(formData: any, doctorFamilyId: string, isFirst: boolean) {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    
    const { data: newHospital, error: hospitalError } = await supabase
      .from('hospitals')
      .insert({
        name: formData.name,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        zip_code: formData.zip_code,
        phone_number: formData.phone_number,
        family_id: doctorFamilyId
      })
      .select()
      .single();

    if (hospitalError) throw hospitalError;

    const { error: linkError } = await supabase.from('doctor_hospitals').insert({
      doctor_id: doctor.id,
      hospital_id: newHospital.id,
      is_primary: isFirst
    });

    if (linkError) throw linkError;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getDoctorSettings() {
  try {
    const { doctor } = await getAuthDoctor();
    return { success: true, profile: doctor };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateDoctorProfile(profileId: string, data: { name: string, specialization: string, qualification: string, bio: string }) {
  try {
    const { supabase } = await getAuthDoctor();
    const { error } = await supabase
      .from('doctors')
      .update(data)
      .eq('id', profileId);
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateDoctorFees(profileId: string, fees: { initial: number, followup: number }) {
  try {
    const { supabase } = await getAuthDoctor();
    const { error } = await supabase
      .from('doctors')
      .update({ consultation_fees: fees })
      .eq('id', profileId);
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPatientDetails(patientId: string) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // Verify Authorization: Check if doctor has active link to patient's family
    const { data: patientProfile, error: profileError } = await supabase
      .from('patient_profiles')
      .select('*')
      .eq('id', patientId)
      .single();

    if (profileError || !patientProfile) {
      throw new Error('Patient profile not found');
    }

    const { data: link, error: linkError } = await supabase
      .from('family_doctors')
      .select('status')
      .eq('doctor_id', doctor.id)
      .eq('family_id', patientProfile.family_id)
      .eq('status', 'active')
      .maybeSingle();

    if (linkError || !link) {
      throw new Error('Unauthorized access. You do not have an active link to this patient.');
    }

    // Now we can fetch the patient's records
    const { data: metrics } = await supabase
      .from('health_metrics')
      .select('*')
      .eq('profile_id', patientId)
      .order('recorded_at', { ascending: false });

    // Assuming we have prescriptions or medications
    const { data: medications } = await supabase
      .from('medications')
      .select('*')
      .eq('profile_id', patientId)
      .order('created_at', { ascending: false });

    // Appointments with this specific doctor
    const { data: appointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('profile_id', patientId)
      .eq('platform_doctor_id', doctor.id)
      .order('date_time', { ascending: false });

    return { 
      success: true, 
      patient: patientProfile,
      metrics: metrics || [],
      medications: medications || [],
      appointments: appointments || []
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
