// ============================================================
// HealthyFamily — Visit Store (Zustand + Supabase)
// ============================================================

import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type { Visit, VisitStatus } from '@/lib/types';

// ── Helpers ─────────────────────────────────────────────────

function mapDbToVisit(d: any): Visit {
  return {
    id: d.id,
    profileId: d.profile_id,
    doctorId: d.doctor_id,
    appointmentId: d.appointment_id,
    visitDate: d.visit_date,
    reason: d.reason,
    diagnosis: d.diagnosis,
    notes: d.notes,
    aiSummary: d.ai_summary,
    prescriptionsGiven: d.prescriptions_given || [],
    testsOrdered: d.tests_ordered || [],
    followUpDate: d.follow_up_date,
    status: d.status as VisitStatus,
    doctor: d.doctors
      ? {
          id: d.doctors.id,
          familyId: d.doctors.family_id,
          name: d.doctors.name,
          specialization: d.doctors.specialization,
          qualification: d.doctors.qualification,
          phone: d.doctors.phone,
          email: d.doctors.email,
          bio: d.doctors.bio,
          avatarUrl: d.doctors.avatar_url,
          address: {
            line1: d.doctors.address_line1,
            city: d.doctors.city,
            state: d.doctors.state,
            postalCode: d.doctors.postal_code,
            country: d.doctors.country,
          },
          latitude: d.doctors.latitude,
          longitude: d.doctors.longitude,
          workingHours: d.doctors.working_hours || {},
          consultationFees: d.doctors.consultation_fees || {},
          rating: Number(d.doctors.rating) || 0,
          createdAt: d.doctors.created_at,
          updatedAt: d.doctors.updated_at,
        }
      : undefined,
    profileName: d.patient_profiles?.name,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  };
}

// ── Store ───────────────────────────────────────────────────

interface VisitState {
  visits: Visit[];
  initialized: boolean;
  loading: boolean;
  initialize: () => Promise<void>;
  addVisit: (visit: Omit<Visit, 'id' | 'createdAt' | 'updatedAt' | 'doctor' | 'profileName'>) => Promise<Visit | null>;
  updateVisit: (id: string, updates: Partial<Visit>) => Promise<void>;
  deleteVisit: (id: string) => Promise<void>;
  getVisit: (id: string) => Visit | undefined;
  getVisitsForProfile: (profileId: string) => Visit[];
  getVisitsForDoctor: (doctorId: string) => Visit[];
  getRecentVisits: (limit?: number) => Visit[];
  getUpcomingFollowUps: () => Visit[];

  // Called by Realtime
  _handleRealtimeInsert: (record: any) => void;
  _handleRealtimeUpdate: (record: any) => void;
  _handleRealtimeDelete: (oldRecord: any) => void;
}

export const useVisitStore = create<VisitState>()((set, get) => ({
  visits: [],
  initialized: false,
  loading: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true });
    const supabase = createClient();

    const { data } = await supabase
      .from('visits')
      .select('*, doctors(*), patient_profiles(name)')
      .order('visit_date', { ascending: false });

    const visits = (data || []).map(mapDbToVisit);
    set({ visits, initialized: true, loading: false });
  },

  addVisit: async (visit) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('visits')
      .insert({
        profile_id: visit.profileId,
        doctor_id: visit.doctorId,
        appointment_id: visit.appointmentId,
        visit_date: visit.visitDate,
        reason: visit.reason,
        diagnosis: visit.diagnosis,
        notes: visit.notes,
        ai_summary: visit.aiSummary,
        prescriptions_given: visit.prescriptionsGiven,
        tests_ordered: visit.testsOrdered,
        follow_up_date: visit.followUpDate,
        status: visit.status,
      })
      .select('*, doctors(*), patient_profiles(name)')
      .single();

    if (error || !data) return null;

    const newVisit = mapDbToVisit(data);
    set((s) => ({ visits: [newVisit, ...s.visits] }));
    return newVisit;
  },

  updateVisit: async (id, updates) => {
    set((s) => ({
      visits: s.visits.map((v) =>
        v.id === id ? { ...v, ...updates, updatedAt: new Date().toISOString() } : v
      ),
    }));

    const supabase = createClient();
    const dbUpdates: any = {};
    if (updates.visitDate !== undefined) dbUpdates.visit_date = updates.visitDate;
    if (updates.reason !== undefined) dbUpdates.reason = updates.reason;
    if (updates.diagnosis !== undefined) dbUpdates.diagnosis = updates.diagnosis;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.aiSummary !== undefined) dbUpdates.ai_summary = updates.aiSummary;
    if (updates.prescriptionsGiven !== undefined) dbUpdates.prescriptions_given = updates.prescriptionsGiven;
    if (updates.testsOrdered !== undefined) dbUpdates.tests_ordered = updates.testsOrdered;
    if (updates.followUpDate !== undefined) dbUpdates.follow_up_date = updates.followUpDate;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.doctorId !== undefined) dbUpdates.doctor_id = updates.doctorId;

    await supabase.from('visits').update(dbUpdates).eq('id', id);
  },

  deleteVisit: async (id) => {
    set((s) => ({ visits: s.visits.filter((v) => v.id !== id) }));
    const supabase = createClient();
    await supabase.from('visits').delete().eq('id', id);
  },

  getVisit: (id) => get().visits.find((v) => v.id === id),

  getVisitsForProfile: (profileId) =>
    get()
      .visits.filter((v) => v.profileId === profileId)
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime()),

  getVisitsForDoctor: (doctorId) =>
    get()
      .visits.filter((v) => v.doctorId === doctorId)
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime()),

  getRecentVisits: (limit = 5) =>
    get()
      .visits.filter((v) => v.status === 'completed')
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime())
      .slice(0, limit),

  getUpcomingFollowUps: () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return get()
      .visits.filter((v) => {
        if (!v.followUpDate) return false;
        const followUp = new Date(v.followUpDate);
        followUp.setHours(0, 0, 0, 0);
        return followUp >= today;
      })
      .sort((a, b) => new Date(a.followUpDate!).getTime() - new Date(b.followUpDate!).getTime());
  },

  // Realtime handlers
  _handleRealtimeInsert: (record) => {
    const visit = mapDbToVisit(record);
    set((s) => {
      if (s.visits.some((v) => v.id === visit.id)) return s;
      return { visits: [visit, ...s.visits] };
    });
  },
  _handleRealtimeUpdate: (record) => {
    const visit = mapDbToVisit(record);
    set((s) => ({
      visits: s.visits.map((v) => (v.id === visit.id ? { ...visit, doctor: v.doctor, profileName: v.profileName } : v)),
    }));
  },
  _handleRealtimeDelete: (oldRecord) => {
    set((s) => ({
      visits: s.visits.filter((v) => v.id !== oldRecord.id),
    }));
  },
}));
