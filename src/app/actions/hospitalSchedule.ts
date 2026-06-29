'use server';

import { createClient } from '@/lib/supabase/server';

export interface ScheduleFilters {
  dateStart?: string;
  dateEnd?: string;
  department?: string;
  doctorId?: string;
}

export async function getHospitalAppointments(hospitalId: string, filters?: ScheduleFilters) {
  const supabase = await createClient();

  let query = supabase
    .from('doctor_hospitals')
    .select('doctor_id, department, doctor:doctors(name)')
    .eq('hospital_id', hospitalId);

  if (filters?.department && filters.department !== 'all') {
    query = query.eq('department', filters.department);
  }
  if (filters?.doctorId && filters.doctorId !== 'all') {
    query = query.eq('doctor_id', filters.doctorId);
  }

  const { data: doctorHospitals, error: dhError } = await query;

  if (dhError || !doctorHospitals || doctorHospitals.length === 0) {
    return [];
  }

  const doctorIds = doctorHospitals.map(dh => dh.doctor_id);

  const doctorMap = new Map();
  doctorHospitals.forEach(dh => {
    // Handling array or object for doctor relationship depending on PostgREST shape
    const docInfo = Array.isArray(dh.doctor) ? dh.doctor[0] : dh.doctor;
    doctorMap.set(dh.doctor_id, {
      name: docInfo?.name || 'Unknown Doctor',
      department: dh.department || 'Unassigned'
    });
  });

  let apptQuery = supabase
    .from('appointments')
    .select(`
      id,
      title,
      type,
      status,
      date_time,
      end_time,
      doctor_id,
      patient:patient_profiles(
        id,
        name,
        avatar_url,
        date_of_birth
      )
    `)
    .in('doctor_id', doctorIds)
    .order('date_time', { ascending: true });

  if (filters?.dateStart) {
    apptQuery = apptQuery.gte('date_time', filters.dateStart);
  }
  if (filters?.dateEnd) {
    // Append T23:59:59 to cover the whole day if it's just a date string
    const endDateTime = filters.dateEnd.includes('T') ? filters.dateEnd : `${filters.dateEnd}T23:59:59.999Z`;
    apptQuery = apptQuery.lte('date_time', endDateTime);
  }

  const { data: appointments, error: apptError } = await apptQuery;

  if (apptError) {
    console.error('Error fetching hospital appointments:', apptError);
    return [];
  }

  return appointments.map(appt => {
    // Safely unwrap patient array if PostgREST returns it as an array
    const patientInfo = Array.isArray(appt.patient) ? appt.patient[0] : appt.patient;
    return {
      ...appt,
      patient: patientInfo,
      doctor_name: doctorMap.get(appt.doctor_id)?.name,
      department: doctorMap.get(appt.doctor_id)?.department
    };
  });
}

export async function getHospitalFilterOptions(hospitalId: string) {
  const supabase = await createClient();
  const { data: doctorHospitals, error: dhError } = await supabase
    .from('doctor_hospitals')
    .select('doctor_id, department, doctor:doctors(name)')
    .eq('hospital_id', hospitalId);

  if (dhError || !doctorHospitals) {
    return { departments: [], doctors: [] };
  }

  const departments = new Set<string>();
  const doctorsMap = new Map<string, string>();

  doctorHospitals.forEach(dh => {
    if (dh.department) departments.add(dh.department);
    const docInfo = Array.isArray(dh.doctor) ? dh.doctor[0] : dh.doctor;
    if (dh.doctor_id && docInfo?.name) {
      doctorsMap.set(dh.doctor_id, docInfo.name);
    }
  });

  return {
    departments: Array.from(departments).sort(),
    doctors: Array.from(doctorsMap.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  };
}
