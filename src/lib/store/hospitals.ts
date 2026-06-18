// ============================================================
// HealthyFamily — Hospital Store (Zustand + Supabase)
// ============================================================

import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type { Hospital, HospitalType } from '@/lib/types';

// ── Helpers ─────────────────────────────────────────────────

function mapDbToHospital(d: any): Hospital {
  return {
    id: d.id,
    familyId: d.family_id,
    name: d.name,
    type: d.type as HospitalType,
    phone: d.phone,
    email: d.email,
    website: d.website,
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
    facilities: d.facilities || [],
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  };
}

// ── Store ───────────────────────────────────────────────────

interface HospitalState {
  hospitals: Hospital[];
  initialized: boolean;
  loading: boolean;
  initialize: () => Promise<void>;
  addHospital: (hospital: Omit<Hospital, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Hospital | null>;
  updateHospital: (id: string, updates: Partial<Hospital>) => Promise<void>;
  deleteHospital: (id: string) => Promise<void>;
  getHospital: (id: string) => Hospital | undefined;
  searchHospitals: (query: string, type?: HospitalType) => Hospital[];
}

export const useHospitalStore = create<HospitalState>()((set, get) => ({
  hospitals: [],
  initialized: false,
  loading: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true });
    const supabase = createClient();

    const { data } = await supabase.from('hospitals').select('*').order('name');
    const hospitals = (data || []).map(mapDbToHospital);
    set({ hospitals, initialized: true, loading: false });
  },

  addHospital: async (hospital) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('hospitals')
      .insert({
        family_id: hospital.familyId,
        name: hospital.name,
        type: hospital.type,
        phone: hospital.phone,
        email: hospital.email,
        website: hospital.website,
        address_line1: hospital.address?.line1,
        address_line2: hospital.address?.line2,
        city: hospital.address?.city,
        state: hospital.address?.state,
        postal_code: hospital.address?.postalCode,
        country: hospital.address?.country,
        latitude: hospital.latitude,
        longitude: hospital.longitude,
        facilities: hospital.facilities,
      })
      .select()
      .single();

    if (error || !data) return null;
    const newHospital = mapDbToHospital(data);
    set((s) => ({ hospitals: [...s.hospitals, newHospital] }));
    return newHospital;
  },

  updateHospital: async (id, updates) => {
    set((s) => ({
      hospitals: s.hospitals.map((h) =>
        h.id === id ? { ...h, ...updates, updatedAt: new Date().toISOString() } : h
      ),
    }));

    const supabase = createClient();
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.type !== undefined) dbUpdates.type = updates.type;
    if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
    if (updates.email !== undefined) dbUpdates.email = updates.email;
    if (updates.website !== undefined) dbUpdates.website = updates.website;
    if (updates.address) {
      if (updates.address.line1 !== undefined) dbUpdates.address_line1 = updates.address.line1;
      if (updates.address.city !== undefined) dbUpdates.city = updates.address.city;
      if (updates.address.state !== undefined) dbUpdates.state = updates.address.state;
      if (updates.address.postalCode !== undefined) dbUpdates.postal_code = updates.address.postalCode;
      if (updates.address.country !== undefined) dbUpdates.country = updates.address.country;
    }
    if (updates.latitude !== undefined) dbUpdates.latitude = updates.latitude;
    if (updates.longitude !== undefined) dbUpdates.longitude = updates.longitude;
    if (updates.facilities !== undefined) dbUpdates.facilities = updates.facilities;

    await supabase.from('hospitals').update(dbUpdates).eq('id', id);
  },

  deleteHospital: async (id) => {
    set((s) => ({ hospitals: s.hospitals.filter((h) => h.id !== id) }));
    const supabase = createClient();
    await supabase.from('hospitals').delete().eq('id', id);
  },

  getHospital: (id) => get().hospitals.find((h) => h.id === id),

  searchHospitals: (query, type) => {
    let filtered = get().hospitals;
    if (query) {
      const q = query.toLowerCase();
      filtered = filtered.filter(
        (h) =>
          h.name.toLowerCase().includes(q) ||
          h.address.city?.toLowerCase().includes(q)
      );
    }
    if (type) {
      filtered = filtered.filter((h) => h.type === type);
    }
    return filtered;
  },
}));
