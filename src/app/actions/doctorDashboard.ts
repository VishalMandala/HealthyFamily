'use server';

import { createClient } from '@/lib/supabase/server';
import { encryptText, decryptText } from '@/lib/encryption';

export async function getAuthDoctor() {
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
    
    // Weekly Appointment Volume for Practice Analytics
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0,0,0,0);
    
    const { data: weekApts } = await supabase
      .from('appointments')
      .select('date_time')
      .eq('platform_doctor_id', doctor.id)
      .gte('date_time', sevenDaysAgo.toISOString());
      
    const weeklyVolume: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      weeklyVolume[d.toISOString().split('T')[0]] = 0;
    }
    
    if (weekApts) {
      weekApts.forEach(apt => {
        const dateStr = apt.date_time.split('T')[0];
        if (weeklyVolume[dateStr] !== undefined) {
          weeklyVolume[dateStr]++;
        }
      });
    }
    
    const weeklyAppointments = Object.keys(weeklyVolume).map(date => ({
      name: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
      date: date,
      appointments: weeklyVolume[date]
    }));

    // Fetch Doctor Rating
    const { data: ratingData } = await supabase
      .from('ratings')
      .select('rating')
      .eq('entity_type', 'doctor')
      .eq('doctor_id', doctor.id);
      
    let averageRating = 0;
    let totalRatings = 0;
    if (ratingData && ratingData.length > 0) {
      totalRatings = ratingData.length;
      const sum = ratingData.reduce((acc, row) => acc + row.rating, 0);
      averageRating = Number((sum / totalRatings).toFixed(1));
    }

    return { 
      success: true, 
      doctor,
      patientsCount,
      todayVisits: appointments || [],
      hoursLogged,
      weeklyAppointments,
      averageRating,
      totalRatings,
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

    const { data: profile } = await supabase
      .from('patient_profiles')
      .select('family_id, name')
      .eq('id', data.profileId)
      .single();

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
    return { 
      success: true, 
      familyId: profile?.family_id,
      patientName: profile?.name,
      doctorName: doctor.name || 'Doctor'
    };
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

export async function updateDoctorBookingLinks(profileId: string, links: any) {
  try {
    const { supabase } = await getAuthDoctor();
    const { error } = await supabase
      .from('doctors')
      .update({ booking_links: links })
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

// ── Visit Notes / Clinical Documentation ─────────────────────

export async function getDoctorVisits() {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    const { data, error } = await supabase
      .from('visits')
      .select(`*, patient_profiles ( id, name, date_of_birth, gender, blood_group )`)
      .eq('doctor_id', doctor.id)
      .order('visit_date', { ascending: false })
      .limit(50);

    if (error) throw error;

    // Get patient list for creating new visits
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

    // Decrypt notes
    const decryptedData = data?.map(visit => ({
      ...visit,
      notes: decryptText(visit.notes)
    }));

    return { success: true, visits: decryptedData || [], patients };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getDiagnosticCenters() {
  try {
    const { supabase } = await getAuthDoctor();
    const { data, error } = await supabase
      .from('diagnostic_centers')
      .select('id, name, city, state')
      .eq('status', 'active');
      
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching diagnostic centers:', error);
    throw new Error('Failed to fetch diagnostic centers');
  }
}

export async function createVisitRecord(data: {
  profileId: string;
  appointmentId?: string;
  visitDate: string;
  reason: string;
  diagnosis: string;
  notes: string;
  prescriptions: { name: string; dosage: string; frequency: string; duration: string }[];
  testsOrdered: { name: string; type: string; notes?: string; centerId?: string }[];
  followUpDate?: string;
  rawTranscript?: string;
  aiStructuredNotes?: any;
}) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // 1. Create Visit Record
    const { data: visitData, error: visitError } = await supabase.from('visits').insert({
      profile_id: data.profileId,
      doctor_id: doctor.id,
      appointment_id: data.appointmentId || null,
      visit_date: data.visitDate,
      reason: data.reason,
      diagnosis: data.diagnosis,
      notes: encryptText(data.notes),
      prescriptions_given: data.prescriptions,
      tests_ordered: data.testsOrdered,
      follow_up_date: data.followUpDate || null,
      status: 'completed',
    }).select('id').single();

    if (visitError) throw visitError;

    // We need the family owner ID for several patient relations
    const { data: profileData } = await supabase
      .from('patient_profiles')
      .select('family_id')
      .eq('id', data.profileId)
      .single();
      
    let patientUserId = null;
    if (profileData) {
      const { data: familyData } = await supabase
        .from('families')
        .select('owner_id')
        .eq('id', profileData.family_id)
        .single();
      patientUserId = familyData?.owner_id;
    }

    // 2. If AI scribe was used, save the transcript
    if (data.rawTranscript || data.aiStructuredNotes) {
      if (patientUserId) {
        const { error: transcriptError } = await supabase.from('clinical_transcripts').insert({
          visit_id: visitData.id,
          doctor_id: doctor.id,
          patient_id: patientUserId,
          raw_transcript: data.rawTranscript || 'Audio transcription mock',
          ai_structured_notes: data.aiStructuredNotes
        });

        if (transcriptError) console.error("Error saving transcript:", transcriptError);
      }
    }

    // 3. Create Lab Appointments for tests ordered
    if (patientUserId && data.testsOrdered && data.testsOrdered.length > 0) {
      const labAppointments = data.testsOrdered
        .filter(test => test.centerId) // Only those assigned to a center
        .map(test => ({
          patient_id: patientUserId,
          center_id: test.centerId,
          referring_doctor_id: doctor.id,
          visit_id: visitData.id,
          scheduled_date: new Date().toISOString().split('T')[0],
          scheduled_time: '09:00:00', // Default mock time
          collection_type: 'center',
          notes: test.name + (test.notes ? ` - ${test.notes}` : ''),
          status: 'pending'
        }));

      if (labAppointments.length > 0) {
        const { error: labError } = await supabase.from('lab_appointments').insert(labAppointments);
        if (labError) console.error("Error creating lab appointments:", labError);
      }
    }
    // 3. If an appointment was linked, mark it as completed
    if (data.appointmentId) {
      await supabase
        .from('appointments')
        .update({ status: 'completed' })
        .eq('id', data.appointmentId);
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ── Prescriptions ────────────────────────────────────────────

export async function getDoctorPrescriptions() {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // Get all visits that have prescriptions given by this doctor
    const { data, error } = await supabase
      .from('visits')
      .select(`id, visit_date, reason, diagnosis, prescriptions_given, patient_profiles ( id, name )`)
      .eq('doctor_id', doctor.id)
      .not('prescriptions_given', 'eq', '[]')
      .order('visit_date', { ascending: false })
      .limit(50);

    if (error) throw error;

    // Get patient list
    const { data: fdData } = await supabase
      .from('family_doctors')
      .select('family_id')
      .eq('doctor_id', doctor.id)
      .eq('status', 'active');

    const familyIds = fdData?.map(fd => fd.family_id) || [];
    
    // Also fetch pharmacies so doctor can select where to send
    const { data: pharmaciesData } = await supabase.from('pharmacies').select('*').eq('is_active', true);
    
    let patients: any[] = [];
    if (familyIds.length > 0) {
      const { data: patientData } = await supabase
        .from('patient_profiles')
        .select('id, name')
        .in('family_id', familyIds);
      patients = patientData || [];
    }

    return { success: true, prescriptions: data || [], patients, pharmacies: pharmaciesData || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function createQuickPrescription(data: {
  profileId: string;
  medicines: { name: string; dosage: string; frequency: string; duration: string; instructions?: string }[];
  diagnosis?: string;
  notes?: string;
  pharmacyId?: string;
}) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    const { data: visitData, error } = await supabase.from('visits').insert({
      profile_id: data.profileId,
      doctor_id: doctor.id,
      visit_date: new Date().toISOString().split('T')[0],
      reason: data.diagnosis || 'Prescription',
      diagnosis: data.diagnosis || '',
      notes: encryptText(data.notes || ''),
      prescriptions_given: data.medicines,
      tests_ordered: [],
      status: 'completed',
    }).select().single();

    if (error) throw error;

    let patientName = 'Patient';
    if (data.pharmacyId && visitData) {
      const { data: profile } = await supabase.from('patient_profiles').select('name').eq('id', data.profileId).single();
      if (profile) patientName = profile.name;

      const medsText = data.medicines.map(m => `${m.name} - ${m.dosage} - ${m.frequency}`).join('\n');
      const { error: pharmacyError } = await supabase.from('pharmacy_orders').insert({
        patient_profile_id: data.profileId,
        doctor_id: doctor.id,
        pharmacy_id: data.pharmacyId,
        visit_id: visitData.id,
        status: 'sent_to_pharmacy',
        pharmacist_notes: encryptText(`Prescription from Dr. ${doctor.name || 'Doctor'}\nDiagnosis: ${data.diagnosis || 'N/A'}\n\nMedicines:\n${medsText}`)
      });
      if (pharmacyError) console.error("Error creating pharmacy order:", pharmacyError);
    }

    return { 
      success: true, 
      pharmacyId: data.pharmacyId,
      patientName,
      doctorName: doctor.name || 'Doctor'
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ── Patient Document Access (Health Vault) ───────────────────

export async function getPatientDocuments(patientId: string) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // Verify doctor is authorized to view this patient
    const { data: patientProfile } = await supabase
      .from('patient_profiles')
      .select('family_id')
      .eq('id', patientId)
      .single();

    if (!patientProfile) throw new Error('Patient not found');

    const { data: link } = await supabase
      .from('family_doctors')
      .select('status')
      .eq('doctor_id', doctor.id)
      .eq('family_id', patientProfile.family_id)
      .eq('status', 'active')
      .maybeSingle();

    if (!link) throw new Error('Unauthorized: No active connection to this patient.');

    const { data: documents, error } = await supabase
      .from('health_documents')
      .select('*')
      .eq('profile_id', patientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, documents: documents || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ── Phase 2: Communication (Telemedicine & Settings) ──────────

export async function getDoctorTelemedicineAppointments() {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    const { data: aptData, error } = await supabase
      .from('appointments')
      .select(`*, patient_profiles ( id, name )`)
      .eq('platform_doctor_id', doctor.id)
      .eq('type', 'video')
      .order('date_time', { ascending: true });

    if (error) throw error;
    return { success: true, appointments: aptData || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateAppointmentMeetingLink(appointmentId: string, meetingLink: string) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    // Ensure the appointment belongs to the logged-in doctor
    const { data: apt } = await supabase
      .from('appointments')
      .select('id')
      .eq('id', appointmentId)
      .eq('platform_doctor_id', doctor.id)
      .single();

    if (!apt) throw new Error('Appointment not found or unauthorized');

    const { error } = await supabase
      .from('appointments')
      .update({ meeting_link: meetingLink })
      .eq('id', appointmentId);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateDoctorWorkingHours(workingHours: any) {
  try {
    const { supabase, doctor } = await getAuthDoctor();

    const { error } = await supabase
      .from('doctors')
      .update({ working_hours: workingHours })
      .eq('id', doctor.id);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPatientHealthTrends(patientId: string) {
  try {
    const { supabase } = await getAuthDoctor();
    // Generate some mock historical data for the charts since we don't have a health_metrics table filled
    const mockVitals = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      return {
        date: d.toLocaleDateString('en-US', { month: 'short' }),
        sys: Math.floor(110 + Math.random() * 20),
        dia: Math.floor(70 + Math.random() * 15),
        weight: Math.floor(150 + Math.random() * 5),
        heartRate: Math.floor(65 + Math.random() * 15)
      };
    });
    
    return { success: true, data: mockVitals };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { GoogleGenAI } from '@google/genai';

export async function generatePatientAISummary(patientId: string) {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    
    // Fetch patient data
    const { data: patient } = await supabase.from('patient_profiles').select('*').eq('id', patientId).single();
    if (!patient) throw new Error("Patient not found");
    
    // Fetch recent visits
    const { data: visits } = await supabase.from('visits').select('*').eq('patient_id', patientId).order('date_time', { ascending: false }).limit(3);
    
    // Fetch recent prescriptions
    const { data: prescriptions } = await supabase.from('prescriptions').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }).limit(3);

    // Build context string
    const context = `
    Patient: ${patient.name} (${patient.gender}, born ${patient.dob})
    Blood Type: ${patient.blood_type || 'Unknown'}
    Allergies: ${patient.allergies?.join(', ') || 'None reported'}
    
    Recent Visits:
    ${visits?.map((v: any) => `- ${v.date_time.split('T')[0]}: ${v.diagnosis} (Notes: ${v.clinical_notes})`).join('\n') || 'None'}
    
    Recent Prescriptions:
    ${prescriptions?.map((p: any) => `- ${p.medication_name} ${p.dosage} for ${p.duration}`).join('\n') || 'None'}
    `;

    // Check if API key exists
    if (!process.env.GEMINI_API_KEY) {
      return { 
        success: true, 
        summary: "⚠️ GEMINI_API_KEY is not configured in the environment. \n\n**Mock Summary:** \n- Patient is generally stable.\n- Needs follow-up for blood pressure.\n- Continue current medication.\n\n**Risk Factors:**\n- High blood pressure (mocked)."
      };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    const prompt = `You are an expert AI clinical assistant for a doctor. Read the following patient history and provide a concise, 3-bullet clinical summary. Also flag any obvious risk factors in a separate "Risk Factors" section. Keep it brief and professional.\n\n${context}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    return { 
      success: true, 
      summary: response.text 
    };

  } catch (error: any) {
    console.error('AI Summary error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Slot Generation Logic
 */
export async function getDoctorAvailableSlots(doctorId: string, dateString: string, durationMinutes: number = 30) {
  try {
    const supabase = await createClient();
    
    // 1. Fetch Doctor Working Hours
    const { data: doctor } = await supabase.from('doctors').select('working_hours').eq('id', doctorId).single();
    if (!doctor) throw new Error("Doctor not found");
    
    const workingHours = doctor.working_hours || {};
    
    // 2. Determine Day of Week
    const targetDate = new Date(dateString);
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek = days[targetDate.getDay()];
    
    const daySchedule = workingHours[dayOfWeek];
    if (!daySchedule || !daySchedule.isWorking) {
      return { success: true, slots: [], message: "Doctor is not working on this day" };
    }
    
    const startStr = daySchedule.startTime || '09:00';
    const endStr = daySchedule.endTime || '17:00';
    
    // 3. Generate all possible slots for the day
    const [startH, startM] = startStr.split(':').map(Number);
    const [endH, endM] = endStr.split(':').map(Number);
    
    let currentSlot = new Date(targetDate);
    currentSlot.setHours(startH, startM, 0, 0);
    
    const endSlot = new Date(targetDate);
    endSlot.setHours(endH, endM, 0, 0);
    
    const possibleSlots: Date[] = [];
    while (currentSlot.getTime() + durationMinutes * 60000 <= endSlot.getTime()) {
      possibleSlots.push(new Date(currentSlot));
      currentSlot.setMinutes(currentSlot.getMinutes() + durationMinutes);
    }
    
    // 4. Fetch existing appointments for that doctor on that date to find overlaps
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    const { data: bookedAppointments } = await supabase
      .from('appointments')
      .select('date_time, duration_minutes')
      .eq('platform_doctor_id', doctorId)
      .gte('date_time', startOfDay.toISOString())
      .lte('date_time', endOfDay.toISOString())
      .neq('status', 'cancelled');
      
    // 5. Filter out overlaps
    const availableSlots = possibleSlots.filter(slot => {
      const slotStart = slot.getTime();
      const slotEnd = slot.getTime() + durationMinutes * 60000;
      
      const isOverlapping = bookedAppointments?.some(apt => {
        const aptStart = new Date(apt.date_time).getTime();
        // Assuming 30 minutes default if duration_minutes is not provided in legacy DB
        const aptDuration = apt.duration_minutes || 30; 
        const aptEnd = aptStart + aptDuration * 60000;
        
        // Overlap condition:
        // Slot starts before Apt ends AND Slot ends after Apt starts
        return slotStart < aptEnd && slotEnd > aptStart;
      });
      
      return !isOverlapping;
    });
    
    return { 
      success: true, 
      slots: availableSlots.map(s => s.toISOString()) 
    };

  } catch (error: any) {
    console.error('Slot generation error:', error);
    return { success: false, error: error.message };
  }
}

export async function getPrescriptionTemplates() {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    const { data, error } = await supabase
      .from('prescription_templates')
      .select('*')
      .eq('doctor_id', doctor.id)
      .order('template_name', { ascending: true });
    
    if (error) throw error;
    return { success: true, templates: data || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function savePrescriptionTemplate(name: string, medicines: any[]) {
  try {
    const { supabase, doctor } = await getAuthDoctor();
    const { data, error } = await supabase
      .from('prescription_templates')
      .insert({
        doctor_id: doctor.id,
        template_name: name,
        medications: medicines
      })
      .select()
      .single();
    
    if (error) throw error;
    return { success: true, template: data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPatientTimeline(patientId: string) {
  try {
    const { supabase } = await getAuthDoctor();

    // 1. Fetch visits
    const { data: visits, error: visitsError } = await supabase
      .from('visits')
      .select('*, doctor:doctor_id (name, specialization)')
      .eq('profile_id', patientId)
      .order('visit_date', { ascending: false });

    if (visitsError) throw visitsError;

    // 2. Fetch radiology reports
    const { data: radiology, error: radError } = await supabase
      .from('radiology_reports')
      .select('*')
      .eq('profile_id', patientId)
      .order('date', { ascending: false });

    if (radError) throw radError;

    // 3. Fetch health metrics
    const { data: metrics, error: metricsError } = await supabase
      .from('health_metrics')
      .select('*')
      .eq('profile_id', patientId)
      .order('recorded_at', { ascending: false });

    if (metricsError) throw metricsError;

    // 4. Fetch lab appointments & reports
    const visitIds = (visits || []).map(v => v.id);
    let labAppts: any[] = [];
    if (visitIds.length > 0) {
      const { data: labs, error: labsError } = await supabase
        .from('lab_appointments')
        .select('*, lab_tests (*), lab_reports (*), diagnostic_centers (*)')
        .in('visit_id', visitIds);
      if (labsError) throw labsError;
      labAppts = labs || [];
    }

    // 5. Compile timeline
    const timeline: any[] = [];

    // Add visits
    (visits || []).forEach(v => {
      timeline.push({
        id: v.id,
        date: v.visit_date,
        type: 'visit',
        title: `Consultation with Dr. ${v.doctor?.name || 'Unknown'}`,
        subtitle: v.doctor?.specialization || 'General Practitioner',
        severity: 'normal',
        details: {
          diagnosis: v.diagnosis,
          notes: decryptText(v.notes),
          ai_summary: v.ai_summary,
          prescriptions: v.prescriptions_given,
          tests_ordered: v.tests_ordered
        }
      });
    });

    // Add radiology reports
    (radiology || []).forEach(r => {
      timeline.push({
        id: r.id,
        date: r.date,
        type: 'radiology',
        title: `Radiology Report - ${r.report_type}`,
        subtitle: `Severity: ${r.severity}`,
        severity: r.severity === 'urgent' ? 'urgent' : r.severity === 'attention_needed' ? 'warning' : 'normal',
        details: {
          clinical_indication: r.clinical_indication,
          findings: r.findings,
          impression: r.impression
        }
      });
    });

    // Add health metrics (group by day to avoid polluting the timeline)
    const metricsByDate = new Map<string, any[]>();
    (metrics || []).forEach(m => {
      const dateStr = new Date(m.recorded_at || m.created_at).toISOString().split('T')[0];
      if (!metricsByDate.has(dateStr)) {
        metricsByDate.set(dateStr, []);
      }
      metricsByDate.get(dateStr)!.push(m);
    });

    metricsByDate.forEach((items, dateStr) => {
      timeline.push({
        id: `metric-${dateStr}`,
        date: dateStr,
        type: 'metric',
        title: `Vitals & Health Metrics`,
        subtitle: `${items.length} metrics recorded`,
        severity: 'normal',
        details: {
          metrics: items.map(i => ({ type: i.type, value: i.value, unit: i.unit }))
        }
      });
    });

    // Add lab tests
    labAppts.forEach(l => {
      timeline.push({
        id: l.id,
        date: l.scheduled_date,
        type: 'lab',
        title: `Lab Test: ${l.lab_tests?.name || 'Diagnostic Test'}`,
        subtitle: l.diagnostic_centers?.name || 'Diagnostic Center',
        severity: l.status === 'completed' ? 'normal' : 'warning',
        details: {
          category: l.lab_tests?.category,
          status: l.status,
          notes: l.notes,
          report: l.lab_reports?.[0] || l.lab_reports || null
        }
      });
    });

    // Sort timeline descending by date
    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return { success: true, timeline };
  } catch (error: any) {
    console.error('Error fetching patient timeline:', error);
    return { success: false, error: error.message };
  }
}

