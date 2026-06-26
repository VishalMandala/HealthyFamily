// ============================================================
// HealthyFamily — Doctor Store (Zustand + Supabase)
// ============================================================

import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type { DoctorProfile, DoctorHospital, DoctorSpecialization } from '@/lib/types';

// ── Helpers ─────────────────────────────────────────────────

function mapDbToDoctor(d: any): DoctorProfile {
  return {
    id: d.id,
    familyId: d.family_id,
    authUserId: d.auth_user_id,
    name: d.name,
    specialization: d.specialization as DoctorSpecialization,
    qualification: d.qualification,
    phone: d.phone,
    email: d.email,
    bio: d.bio,
    avatarUrl: d.avatar_url,
    address: {
      line1: d.address_line1,
      line2: d.address_line2,
      city: d.city,
      state: d.state,
      postalCode: d.postal_code,
      country: d.country,
    },
    latitude: d.latitude,
    longitude: d.longitude,
    workingHours: d.working_hours || {},
    consultationFees: d.consultation_fees || {},
    rating: Number(d.rating) || 0,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  };
}

function doctorToDb(doc: Partial<DoctorProfile> & { familyId?: string, authUserId?: string }) {
  const dbObj: any = {};
  if (doc.familyId !== undefined) dbObj.family_id = doc.familyId;
  if (doc.authUserId !== undefined) dbObj.auth_user_id = doc.authUserId;
  if (doc.name !== undefined) dbObj.name = doc.name;
  if (doc.specialization !== undefined) dbObj.specialization = doc.specialization;
  if (doc.qualification !== undefined) dbObj.qualification = doc.qualification;
  if (doc.phone !== undefined) dbObj.phone = doc.phone;
  if (doc.email !== undefined) dbObj.email = doc.email;
  if (doc.bio !== undefined) dbObj.bio = doc.bio;
  if (doc.avatarUrl !== undefined) dbObj.avatar_url = doc.avatarUrl;
  if (doc.address) {
    if (doc.address.line1 !== undefined) dbObj.address_line1 = doc.address.line1;
    if (doc.address.line2 !== undefined) dbObj.address_line2 = doc.address.line2;
    if (doc.address.city !== undefined) dbObj.city = doc.address.city;
    if (doc.address.state !== undefined) dbObj.state = doc.address.state;
    if (doc.address.postalCode !== undefined) dbObj.postal_code = doc.address.postalCode;
    if (doc.address.country !== undefined) dbObj.country = doc.address.country;
  }
  if (doc.latitude !== undefined) dbObj.latitude = doc.latitude;
  if (doc.longitude !== undefined) dbObj.longitude = doc.longitude;
  if (doc.workingHours !== undefined) dbObj.working_hours = doc.workingHours;
  if (doc.consultationFees !== undefined) dbObj.consultation_fees = doc.consultationFees;
  if (doc.rating !== undefined) dbObj.rating = doc.rating;
  return dbObj;
}

// ── Store ───────────────────────────────────────────────────

interface DoctorState {
  doctors: DoctorProfile[];
  doctorHospitals: DoctorHospital[];
  initialized: boolean;
  loading: boolean;
  initialize: () => Promise<void>;
  linkDoctorToFamily: (doctorId: string) => Promise<DoctorProfile | null>;
  addCustomDoctor: (doctor: Partial<DoctorProfile>) => Promise<DoctorProfile | null>;
  updateDoctor: (id: string, updates: Partial<DoctorProfile>) => Promise<void>;
  deleteDoctor: (id: string) => Promise<void>;
  getDoctor: (id: string) => DoctorProfile | undefined;
  searchDoctors: (query: string, specialization?: DoctorSpecialization, city?: string) => DoctorProfile[];
  getDoctorsForProfile: (profileId: string, visits: { doctorId?: string }[]) => DoctorProfile[];
  linkDoctorToHospital: (doctorId: string, hospitalId: string, department?: string, isPrimary?: boolean) => Promise<void>;
  unlinkDoctorFromHospital: (id: string) => Promise<void>;
  getHospitalsForDoctor: (doctorId: string) => DoctorHospital[];

  // Called by Realtime
  _handleRealtimeInsert: (record: any) => void;
  _handleRealtimeUpdate: (record: any) => void;
  _handleRealtimeDelete: (oldRecord: any) => void;
}

export const useDoctorStore = create<DoctorState>()((set, get) => ({
  doctors: [],
  doctorHospitals: [],
  initialized: false,
  loading: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true });
    const supabase = createClient();

    const { data: doctorsData } = await supabase
      .from('doctors')
      .select('*')
      .order('name');

    const { data: dhData } = await supabase
      .from('doctor_hospitals')
      .select('*, hospitals(*)');

    const doctors = (doctorsData || []).map(mapDbToDoctor);
    const doctorHospitals: DoctorHospital[] = (dhData || []).map((dh: any) => ({
      id: dh.id,
      doctorId: dh.doctor_id,
      hospitalId: dh.hospital_id,
      department: dh.department,
      isPrimary: dh.is_primary,
      hospital: dh.hospitals ? {
        id: dh.hospitals.id,
        familyId: dh.hospitals.family_id,
        name: dh.hospitals.name,
        type: dh.hospitals.type,
        phone: dh.hospitals.phone,
        email: dh.hospitals.email,
        website: dh.hospitals.website,
        address: {
          line1: dh.hospitals.address_line1,
          city: dh.hospitals.city,
          state: dh.hospitals.state,
          postalCode: dh.hospitals.postal_code,
          country: dh.hospitals.country,
        },
        latitude: dh.hospitals.latitude,
        longitude: dh.hospitals.longitude,
        facilities: dh.hospitals.facilities || [],
        createdAt: dh.hospitals.created_at,
        updatedAt: dh.hospitals.updated_at,
      } : undefined,
    }));

    set({ doctors, doctorHospitals, initialized: true, loading: false });
  },

  linkDoctorToFamily: async (doctorId: string) => {
    const supabase = createClient();
    
    // 1. Get the current user's family
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;
    
    const { data: memberData } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', userData.user.id)
      .eq('status', 'active')
      .limit(1)
      .single();
      
    if (!memberData?.family_id) return null;

    // 2. Link the doctor
    const { error: linkError } = await supabase
      .from('family_doctors')
      .insert({
        family_id: memberData.family_id,
        doctor_id: doctorId,
        status: 'active'
      });
      
    if (linkError && linkError.code !== '23505') { // Ignore unique constraint violation
      console.error('Error linking doctor:', JSON.stringify(linkError, null, 2));
      return null;
    }

    // 3. Fetch the linked doctor details to add to state
    const { data: docData, error: docError } = await supabase
      .from('doctors')
      .select('*')
      .eq('id', doctorId)
      .single();
      
    if (docError || !docData) return null;

    const newDoc = mapDbToDoctor(docData);
    set((s) => ({ 
      doctors: s.doctors.some(d => d.id === newDoc.id) 
        ? s.doctors 
        : [...s.doctors, newDoc] 
    }));
    return newDoc;
  },

  addCustomDoctor: async (doctor) => {
    const supabase = createClient();
    
    // 1. Get the current user's family
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;
    
    const { data: memberData } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', userData.user.id)
      .eq('status', 'active')
      .limit(1)
      .single();
      
    if (!memberData?.family_id) return null;

    // 2. Insert the custom doctor into doctors table with family_id set
    const dbDoctor = doctorToDb(doctor);
    dbDoctor.family_id = memberData.family_id;
    // Generate an ID if needed or let DB handle it, but we can't easily generate UUID without a library if we don't have it imported.
    // Actually, crypto.randomUUID() is available in modern browsers.
    const customId = crypto.randomUUID();
    dbDoctor.id = customId;

    const { error } = await supabase
      .from('doctors')
      .insert(dbDoctor);

    if (error) {
      console.error('Error adding custom doctor:', JSON.stringify(error, null, 2), error);
      return null;
    }

    // Now manually fetch it back to ensure we have the exact DB record
    const { data: insertedDoc, error: fetchError } = await supabase
      .from('doctors')
      .select('*')
      .eq('id', customId)
      .single();
      
    if (fetchError || !insertedDoc) {
      console.warn('Custom doctor inserted but could not be fetched back (RLS issue?):', fetchError);
      // Construct a fallback doc
      const fallbackDoc = {
        ...dbDoctor,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const newDoc = mapDbToDoctor(fallbackDoc);
      set((s) => ({ doctors: [...s.doctors, newDoc] }));
      return newDoc;
    }

    const newDoc = mapDbToDoctor(insertedDoc);
    set((s) => ({ doctors: [...s.doctors, newDoc] }));
    return newDoc;
  },

  updateDoctor: async (id, updates) => {
    // Optimistic update
    set((s) => ({
      doctors: s.doctors.map((d) =>
        d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
      ),
    }));

    const supabase = createClient();
    const dbUpdates = doctorToDb({ ...updates, familyId: '' } as any);
    delete dbUpdates.family_id;
    await supabase.from('doctors').update(dbUpdates).eq('id', id);
  },

  deleteDoctor: async (id) => {
    set((s) => ({
      doctors: s.doctors.filter((d) => d.id !== id),
      doctorHospitals: s.doctorHospitals.filter((dh) => dh.doctorId !== id),
    }));
    const supabase = createClient();
    await supabase.from('doctors').delete().eq('id', id);
  },

  getDoctor: (id) => get().doctors.find((d) => d.id === id),

  searchDoctors: (query, specialization, city) => {
    let filtered = get().doctors;
    if (query) {
      const q = query.toLowerCase();
      filtered = filtered.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q) ||
          d.qualification?.toLowerCase().includes(q)
      );
    }
    if (specialization) {
      filtered = filtered.filter((d) => d.specialization === specialization);
    }
    if (city) {
      const c = city.toLowerCase();
      filtered = filtered.filter((d) => d.address.city?.toLowerCase().includes(c));
    }
    return filtered;
  },

  getDoctorsForProfile: (profileId, visits) => {
    const doctorIds = new Set(
      visits
        .filter((v: any) => v.profileId === profileId && v.doctorId)
        .map((v: any) => v.doctorId)
    );
    return get().doctors.filter((d) => doctorIds.has(d.id));
  },

  linkDoctorToHospital: async (doctorId, hospitalId, department, isPrimary = false) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('doctor_hospitals')
      .insert({ doctor_id: doctorId, hospital_id: hospitalId, department, is_primary: isPrimary })
      .select('*, hospitals(*)')
      .single();

    if (data && !error) {
      const dh: DoctorHospital = {
        id: data.id,
        doctorId: data.doctor_id,
        hospitalId: data.hospital_id,
        department: data.department,
        isPrimary: data.is_primary,
        hospital: data.hospitals ? {
          id: data.hospitals.id,
          familyId: data.hospitals.family_id,
          name: data.hospitals.name,
          type: data.hospitals.type,
          phone: data.hospitals.phone,
          email: data.hospitals.email,
          website: data.hospitals.website,
          address: {
            line1: data.hospitals.address_line1,
            city: data.hospitals.city,
            state: data.hospitals.state,
            postalCode: data.hospitals.postal_code,
            country: data.hospitals.country,
          },
          latitude: data.hospitals.latitude,
          longitude: data.hospitals.longitude,
          facilities: data.hospitals.facilities || [],
          createdAt: data.hospitals.created_at,
          updatedAt: data.hospitals.updated_at,
        } : undefined,
      };
      set((s) => ({ doctorHospitals: [...s.doctorHospitals, dh] }));
    }
  },

  unlinkDoctorFromHospital: async (id) => {
    set((s) => ({ doctorHospitals: s.doctorHospitals.filter((dh) => dh.id !== id) }));
    const supabase = createClient();
    await supabase.from('doctor_hospitals').delete().eq('id', id);
  },

  getHospitalsForDoctor: (doctorId) =>
    get().doctorHospitals.filter((dh) => dh.doctorId === doctorId),

  // Realtime handlers
  _handleRealtimeInsert: (record) => {
    const doc = mapDbToDoctor(record);
    set((s) => {
      if (s.doctors.some((d) => d.id === doc.id)) return s;
      return { doctors: [...s.doctors, doc] };
    });
  },
  _handleRealtimeUpdate: (record) => {
    const doc = mapDbToDoctor(record);
    set((s) => ({
      doctors: s.doctors.map((d) => (d.id === doc.id ? doc : d)),
    }));
  },
  _handleRealtimeDelete: (oldRecord) => {
    set((s) => ({
      doctors: s.doctors.filter((d) => d.id !== oldRecord.id),
    }));
  },
}));
