// ============================================================
// HealthyFamily — App Store (Zustand)
// ============================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createClient } from '@/lib/supabase/client';
import { db } from '../offline/db';
import { zustandIdbStorage } from './offline-storage';
import type {
  User, Family, FamilyMember, PatientProfile, HealthDocument,
  Medication, MedicationLog, AdherenceLog, Appointment, PrescriptionAnalysis, ExtractedMedicine,
  PregnancyProfile, ActivityItem, Notification, AIConversation,
  Vaccination, HealthMetric, HealthMetricType, RadiologyReport,
  DischargeCareplan, MilestoneAchievement
} from '@/lib/types';
import { extractPrescriptionWithAI } from '@/app/actions/ai-prescription';
import {
  mockCurrentUser, mockFamily, mockFamilyMembers, mockProfiles,
  mockDocuments, mockMedications, mockAdherenceLogs, mockAppointments,
  mockPrescriptionAnalyses, mockPregnancyProfile, mockActivities,
  mockNotifications, mockAIConversations, mockVaccinations, mockHealthMetrics,
} from '@/lib/api/mock-data';

// ── Auth Store ──────────────────────────────────────────────

interface AuthState {
  user: any | null; // Supabase user
  isAuthenticated: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  isAuthenticated: false,
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    
    // Listen for auth changes
    supabase.auth.onAuthStateChange((_event, newSession) => {
      set({
        user: newSession?.user || null,
        isAuthenticated: !!newSession,
      });
    });

    set({ 
      user: session?.user || null, 
      isAuthenticated: !!session,
      initialized: true 
    });
  },
  login: async (email, password) => {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.session) return false;
    set({ user: data.session.user, isAuthenticated: true });
    return true;
  },
  signup: async (email, password, name) => {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
      }
    });
    if (error || !data.session) return false;
    set({ user: data.session.user, isAuthenticated: true });
    return true;
  },
  logout: async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    set({ user: null, isAuthenticated: false });
  },
}));

// ── Family Store ────────────────────────────────────────────

interface FamilyState {
  family: Family | null;
  members: FamilyMember[];
  initialized: boolean;
  initialize: () => Promise<void>;
  createFamily: (name: string, description?: string) => Promise<void>;
  joinFamily: (inviteCode: string) => Promise<boolean>;
  setFamily: (family: Family) => void;
  addMember: (member: FamilyMember) => void;
  updateMemberRole: (memberId: string, role: FamilyMember['role']) => void;
  removeMember: (memberId: string) => void;
}

export const useFamilyStore = create<FamilyState>()((set, get) => ({
  family: null,
  members: [],
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return;
    
    // Get the first active family the user belongs to
    const { data: memberData } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
      .single();
    
    const userFamilyId = memberData?.family_id;
      
    if (userFamilyId) {
      // Load existing family
      const { data: familyData, error: fError } = await supabase
        .from('families')
        .select(`
          *,
          family_members (
            *,
            users (*)
          )
        `)
        .eq('id', userFamilyId)
        .single();
        
      if (!fError && familyData) {
        const familyObj: Family = {
          id: familyData.id,
          name: familyData.name,
          description: familyData.description,
          inviteCode: familyData.invite_code,
          createdAt: familyData.created_at,
          updatedAt: familyData.updated_at || familyData.created_at
        };
        const membersList: FamilyMember[] = familyData.family_members.map((m: any) => ({
          id: m.id,
          familyId: m.family_id,
          userId: m.user_id,
          role: m.role as any,
          status: m.status,
          user: {
            id: m.users.id,
            email: m.users.email,
            name: m.users.name,
            avatarUrl: m.users.avatar_url,
          },
          joinedAt: m.created_at
        }));
        set({ family: familyObj, members: membersList, initialized: true });
        return;
      }
    }

    // Auto-create family if one doesn't exist
    await get().createFamily('My Family', 'Automatically created family group');
    
    const { data: newMemberData } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (newMemberData?.family_id) {
      const { data: familyData } = await supabase.from('families').select('*').eq('id', newMemberData.family_id).single();
      if (familyData) {
        set({
          family: {
            id: familyData.id,
            name: familyData.name,
            description: familyData.description,
            inviteCode: familyData.invite_code,
            createdAt: familyData.created_at,
            updatedAt: familyData.created_at
          },
          members: [{
            id: 'temp',
            familyId: familyData.id,
            userId: user.id,
            role: 'owner',
            status: 'active',
            user: { 
              id: user.id, 
              email: user.email || '', 
              name: user.user_metadata?.full_name || '', 
              avatarUrl: '',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }],
          initialized: true
        });
        return;
      }
    }

    set({ initialized: true });
  },
  createFamily: async (name, description) => {
    const supabase = createClient();
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Create family
    const { data: familyData, error: fError } = await supabase
      .from('families')
      .insert({ name, description, invite_code: inviteCode })
      .select()
      .single();
      
    if (fError || !familyData) return;
    
    // Create owner member
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    
    await supabase.from('family_members').insert({
      family_id: familyData.id,
      user_id: userData.user.id,
      role: 'owner'
    });
    
    // Reload state
    set({ initialized: false });
    await get().initialize();
  },
  joinFamily: async (inviteCode: string) => {
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error("Not authenticated");

    // Find family by invite code
    const { data: familyData, error: fError } = await supabase
      .from('families')
      .select('id')
      .eq('invite_code', inviteCode.toUpperCase())
      .single();

    if (fError || !familyData) {
      throw new Error("Invalid invite code or family not found");
    }

    // Join family (status defaults to active as per migration 0017)
    const { error: joinError } = await supabase
      .from('family_members')
      .insert({
        family_id: familyData.id,
        user_id: userData.user.id,
        role: 'member',
        status: 'active'
      });

    if (joinError) {
      if (joinError.code === '23505') {
        throw new Error("You are already a member of this family");
      }
      throw new Error("Failed to join family");
    }

    // Reload state
    set({ initialized: false });
    await get().initialize();
    return true;
  },
  setFamily: (family) => set({ family }),
  addMember: (member) => set((s) => ({ members: [...s.members, member] })),
  updateMemberRole: (memberId, role) =>
    set((s) => ({
      members: s.members.map(m => m.id === memberId ? { ...m, role } : m),
    })),
  removeMember: (memberId) =>
    set((s) => ({ members: s.members.filter(m => m.id !== memberId) })),
}));

// ── Profile Store ───────────────────────────────────────────

interface ProfileState {
  profiles: PatientProfile[];
  selectedProfileId: string | null;
  initialized: boolean;
  initialize: () => Promise<void>;
  addProfile: (profile: Omit<PatientProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string | null>;
  updateProfile: (id: string, updates: Partial<PatientProfile>) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  selectProfile: (id: string | null) => void;
  getProfile: (id: string) => PatientProfile | undefined;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
  profiles: [],
  selectedProfileId: null,
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('patient_profiles').select('*');
    
    if (data && data.length > 0) {
      const mapped = data.map((d: any) => ({
        id: d.id,
        familyId: d.family_id,
        firstName: d.first_name || (d.name ? d.name.split(' ')[0] : 'Unknown'),
        middleName: d.middle_name || '',
        lastName: d.last_name || (d.name && d.name.includes(' ') ? d.name.substring(d.name.indexOf(' ') + 1) : ''),
        phone: d.phone || '',
        dateOfBirth: d.date_of_birth,
        gender: d.gender as any,
        bloodGroup: d.blood_group as any,
        avatarUrl: d.avatar_url,
        emergencyContacts: d.emergency_contacts || [],
        conditions: d.chronic_conditions || [],
        allergies: d.allergies || [],
        surgeries: [],
        medicalHistory: [],
        abhaNumber: d.abha_number,
        abhaLinkedAt: d.abha_linked_at,
        isAbhaLinked: d.is_abha_linked,
        xp: d.xp || 0,
        level: d.level || 1,
        createdAt: d.created_at,
        updatedAt: d.updated_at || d.created_at
      }));
      set({ 
        profiles: mapped, 
        selectedProfileId: mapped.length > 0 ? mapped[0].id : null,
        initialized: true 
      });
    } else {
      // Auto-provision a profile if the user has none
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      
      if (user) {
        const { useFamilyStore } = await import('@/lib/store');
        const familyId = useFamilyStore.getState().family?.id;
        
        if (familyId) {
          const meta = user.user_metadata || {};
          
          let profileName = 'My Profile';
          if (meta.first_name || meta.last_name) {
            profileName = [meta.first_name, meta.middle_name, meta.last_name].filter(Boolean).join(' ');
          } else if (meta.full_name) {
            profileName = meta.full_name;
          } else if (user.email) {
            profileName = user.email.split('@')[0];
          }

          const newProfile = {
            family_id: familyId,
            name: profileName,
            date_of_birth: meta.dob || '2000-01-01',
            gender: meta.gender || 'prefer-not-to-say'
          };
          
          const { data: insertedData, error: insertError } = await supabase
            .from('patient_profiles')
            .insert(newProfile)
            .select('*')
            .single();
            
          if (!insertError && insertedData) {
            const mapped = {
              id: insertedData.id,
              familyId: insertedData.family_id,
              firstName: insertedData.first_name || (insertedData.name ? insertedData.name.split(' ')[0] : 'Unknown'),
              middleName: insertedData.middle_name || '',
              lastName: insertedData.last_name || (insertedData.name && insertedData.name.includes(' ') ? insertedData.name.substring(insertedData.name.indexOf(' ') + 1) : ''),
              phone: insertedData.phone || '',
              dateOfBirth: insertedData.date_of_birth,
              gender: insertedData.gender as any,
              bloodGroup: insertedData.blood_group as any,
              avatarUrl: insertedData.avatar_url,
              emergencyContacts: insertedData.emergency_contacts || [],
              conditions: insertedData.chronic_conditions || [],
              allergies: insertedData.allergies || [],
              surgeries: [],
              medicalHistory: [],
              abhaNumber: insertedData.abha_number,
              abhaLinkedAt: insertedData.abha_linked_at,
              isAbhaLinked: insertedData.is_abha_linked,
              xp: insertedData.xp || 0,
              level: insertedData.level || 1,
              createdAt: insertedData.created_at,
              updatedAt: insertedData.updated_at || insertedData.created_at
            };
            set({
              profiles: [mapped],
              selectedProfileId: mapped.id,
              initialized: true
            });
            return;
          }
        }
      }
      set({ initialized: true });
    }
  },
  addProfile: async (profile) => {
    const supabase = createClient();
    const { data, error } = await supabase.from('patient_profiles').insert({
      family_id: profile.familyId,
      first_name: profile.firstName,
      middle_name: profile.middleName,
      last_name: profile.lastName,
      phone: profile.phone,
      date_of_birth: profile.dateOfBirth,
      gender: profile.gender,
      blood_group: profile.bloodGroup,
      avatar_url: profile.avatarUrl,
      emergency_contacts: profile.emergencyContacts,
      parental_consent_verified_at: profile.parentalConsentVerifiedAt,
      guardian_user_id: profile.guardianUserId
    }).select().single();
    
    if (error) {
      console.error("Failed to add profile:", error);
      alert(`Failed to create profile: ${error.message}`);
    }
    
    if (data) {
      const newProfile: PatientProfile = {
        id: data.id,
        familyId: data.family_id,
        firstName: data.first_name || '',
        middleName: data.middle_name || '',
        lastName: data.last_name || '',
        phone: data.phone || '',
        dateOfBirth: data.date_of_birth,
        gender: data.gender as any,
        bloodGroup: data.blood_group as any,
        avatarUrl: data.avatar_url,
        emergencyContacts: data.emergency_contacts || [],
        conditions: [],
        allergies: [],
        surgeries: [],
        medicalHistory: [],
        xp: data.xp || 0,
        level: data.level || 1,
        createdAt: data.created_at,
        updatedAt: data.updated_at || data.created_at,
        parentalConsentVerifiedAt: data.parental_consent_verified_at,
        guardianUserId: data.guardian_user_id
      };
      set((s) => ({ profiles: [...s.profiles, newProfile] }));
      return newProfile.id;
    }
    return null;
  },
  updateProfile: async (id, updates) => {
    set((s) => ({
      profiles: s.profiles.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p),
    }));
    const supabase = createClient();
    const dbUpdates: any = {};
    if (updates.firstName !== undefined) dbUpdates.first_name = updates.firstName;
    if (updates.middleName !== undefined) dbUpdates.middle_name = updates.middleName;
    if (updates.lastName !== undefined) dbUpdates.last_name = updates.lastName;
    if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
    if (updates.dateOfBirth !== undefined) dbUpdates.date_of_birth = updates.dateOfBirth;
    if (updates.gender !== undefined) dbUpdates.gender = updates.gender;
    if (updates.bloodGroup !== undefined) dbUpdates.blood_group = updates.bloodGroup;
    if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
    if (updates.emergencyContacts !== undefined) dbUpdates.emergency_contacts = updates.emergencyContacts;
    if (updates.allergies !== undefined) dbUpdates.allergies = updates.allergies;
    if (updates.conditions !== undefined) dbUpdates.chronic_conditions = updates.conditions;
    
    await supabase.from('patient_profiles').update(dbUpdates).eq('id', id);

  },
  deleteProfile: async (id) => {
    set((s) => ({ profiles: s.profiles.filter(p => p.id !== id) }));
    const supabase = createClient();
    await supabase.from('patient_profiles').delete().eq('id', id);
  },
  selectProfile: (id) => set({ selectedProfileId: id }),
  getProfile: (id) => get().profiles.find(p => p.id === id),
}), { name: 'hf-profiles', storage: zustandIdbStorage })
);

// ── Vault Store ─────────────────────────────────────────────

interface VaultState {
  documents: HealthDocument[];
  searchQuery: string;
  selectedCategory: string | null;
  initialized: boolean;
  initialize: () => Promise<void>;
  addDocument: (doc: HealthDocument) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (cat: string | null) => void;
  getDocumentsForProfile: (profileId: string) => HealthDocument[];
}

export const useVaultStore = create<VaultState>()((set, get) => ({
  documents: [],
  searchQuery: '',
  selectedCategory: null,
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('vault_documents').select('*');
    if (data) {
      const mapped = data.map((d: any) => ({
        id: d.id,
        profileId: d.profile_id,
        uploadedBy: d.uploaded_by,
        title: d.title,
        category: d.category,
        fileType: d.file_type as any,
        fileSize: d.file_size,
        date: d.date,
        tags: d.tags || [],
        fileUrl: d.file_url,
        createdAt: d.created_at,
        updatedAt: d.updated_at
      }));
      set({ documents: mapped, initialized: true });
    }
  },
  addDocument: async (doc) => {
    set((s) => ({ documents: [doc, ...s.documents] }));
    const supabase = createClient();
    await supabase.from('vault_documents').insert({
      id: doc.id,
      profile_id: doc.profileId,
      uploaded_by: doc.uploadedBy,
      title: doc.title,
      category: doc.category,
      file_type: doc.fileType,
      file_size: doc.fileSize,
      date: doc.date,
      tags: doc.tags,
      file_url: doc.fileUrl
    });
  },
  deleteDocument: async (id) => {
    set((s) => ({ documents: s.documents.filter(d => d.id !== id) }));
    const supabase = createClient();
    await supabase.from('vault_documents').delete().eq('id', id);
  },
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedCategory: (cat) => set({ selectedCategory: cat }),
  getDocumentsForProfile: (profileId) =>
    get().documents.filter(d => d.profileId === profileId),
}));

// ── Medication Store ────────────────────────────────────────

interface MedicationState {
  medications: Medication[];
  medicationLogs: MedicationLog[];
  initialized: boolean;
  initialize: () => Promise<void>;
  addMedication: (med: Medication) => Promise<void>;
  updateMedication: (id: string, updates: Partial<Medication>) => Promise<void>;
  deleteMedication: (id: string) => Promise<void>;
  logMedication: (medicationId: string, profileId: string, status: 'taken' | 'skipped' | 'pending', date: string) => Promise<void>;
  getMedicationsForProfile: (profileId: string) => Medication[];
  getLogsForProfileAndDate: (profileId: string, date: string) => MedicationLog[];
  getStreakForProfile: (profileId: string) => number;
  getAdherenceForProfile: (profileId: string) => number;
}

export const useMedicationStore = create<MedicationState>()(
  persist(
    (set, get) => ({
  medications: [],
  medicationLogs: [],
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    
    // Fetch medications
    const { data: medsData } = await supabase.from('medications').select('*');
    let mappedMeds: Medication[] = [];
    if (medsData) {
      mappedMeds = medsData.map((d: any) => ({
        id: d.id,
        profileId: d.profile_id,
        name: d.name,
        dosage: d.dosage,
        frequency: d.frequency,
        purpose: d.purpose,
        prescribedBy: d.prescribed_by,
        startDate: d.start_date,
        endDate: d.end_date,
        instructions: d.instructions,
        timesOfDay: d.time_of_day || [],
        isCritical: d.is_critical || false,
        active: d.status === 'active',
        createdAt: d.created_at,
        updatedAt: d.updated_at || d.created_at
      }));
    }

    // Fetch medication logs
    const { data: logsData } = await supabase.from('medication_logs').select('*');
    let mappedLogs: MedicationLog[] = [];
    if (logsData) {
      mappedLogs = logsData.map((d: any) => ({
        id: d.id,
        medicationId: d.medication_id,
        profileId: d.profile_id,
        date: d.date,
        status: d.status as any,
        loggedAt: d.logged_at,
        notes: d.notes,
      }));
    }

    set({ medications: mappedMeds, medicationLogs: mappedLogs, initialized: true });
  },
  addMedication: async (med) => {
    set((s) => ({ medications: [...s.medications, med] }));
    await db.sync_queue.add({
      action: 'INSERT_MEDICATION',
      payload: {
        id: med.id,
        profile_id: med.profileId,
        name: med.name,
        dosage: med.dosage,
        frequency: med.frequency,
        purpose: med.purpose,
        prescribed_by: med.prescribedBy,
        start_date: med.startDate,
        end_date: med.endDate,
        instructions: med.instructions,
        time_of_day: med.timesOfDay,
        status: med.active ? 'active' : 'inactive'
      },
      status: 'pending',
      timestamp: new Date().toISOString(),
      retryCount: 0
    });
    if (typeof window !== 'undefined' && navigator.onLine) {
      window.dispatchEvent(new Event('trigger-sync'));
    }
  },
  updateMedication: async (id, updates) => {
    set((s) => ({
      medications: s.medications.map(m => m.id === id ? { ...m, ...updates } : m),
    }));
    const supabase = createClient();
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.active !== undefined) dbUpdates.status = updates.active ? 'active' : 'inactive';
    if (updates.dosage !== undefined) dbUpdates.dosage = updates.dosage;
    if (updates.frequency !== undefined) dbUpdates.frequency = updates.frequency;
    if (updates.purpose !== undefined) dbUpdates.purpose = updates.purpose;
    if (updates.prescribedBy !== undefined) dbUpdates.prescribed_by = updates.prescribedBy;
    if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate;
    if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate;
    if (updates.instructions !== undefined) dbUpdates.instructions = updates.instructions;
    if (updates.timesOfDay !== undefined) dbUpdates.time_of_day = updates.timesOfDay;
    
    await supabase.from('medications').update(dbUpdates).eq('id', id);
  },
  deleteMedication: async (id) => {
    set((s) => ({ medications: s.medications.filter(m => m.id !== id) }));
    const supabase = createClient();
    await supabase.from('medications').delete().eq('id', id);
  },
  logMedication: async (medicationId, profileId, status, date) => {
    const existingIdx = get().medicationLogs.findIndex(
      l => l.medicationId === medicationId && l.date === date
    );

    const tempId = crypto.randomUUID();
    let actionType = '';
    let dbPayload: any = null;

    if (existingIdx >= 0) {
      const existing = get().medicationLogs[existingIdx];
      const updated = { ...existing, status };
      set((s) => {
        const newLogs = [...s.medicationLogs];
        newLogs[existingIdx] = updated;
        return { medicationLogs: newLogs };
      });
      actionType = 'UPDATE_MEDICATION_LOG';
      dbPayload = { id: existing.id, status };
    } else {
      const newLog: MedicationLog = {
        id: tempId,
        medicationId,
        profileId,
        date,
        status
      };
      set((s) => ({ medicationLogs: [...s.medicationLogs, newLog] }));
      actionType = 'INSERT_MEDICATION_LOG';
      dbPayload = {
        tempId,
        profile_id: profileId,
        medication_id: medicationId,
        date,
        status
      };
    }

    await db.sync_queue.add({
      action: actionType,
      payload: dbPayload,
      status: 'pending',
      timestamp: new Date().toISOString(),
      retryCount: 0
    });

    if (typeof window !== 'undefined' && navigator.onLine) {
      window.dispatchEvent(new Event('trigger-sync'));
    }
  },
  getMedicationsForProfile: (profileId) =>
    get().medications.filter(m => m.profileId === profileId && m.active),
  getLogsForProfileAndDate: (profileId, date) => 
    get().medicationLogs.filter(l => l.profileId === profileId && l.date === date),
  getStreakForProfile: (profileId) => {
    const logs = get().medicationLogs.filter(l => l.profileId === profileId && l.status === 'taken');
    if (logs.length === 0) return 0;
    
    // Get unique dates sorted descending
    const dates = [...new Set(logs.map(l => l.date))].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Start checking from today or yesterday
    let checkDate = new Date(today);
    
    // If no taken dose today, check if streak continued until yesterday
    const hasToday = dates.includes(today.toISOString().split('T')[0]);
    if (!hasToday) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    
    for (let i = 0; i < dates.length; i++) {
      const d = new Date(dates[i]);
      d.setHours(0, 0, 0, 0);
      
      if (d.getTime() === checkDate.getTime()) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (d.getTime() < checkDate.getTime()) {
        break; // Gap found
      }
    }
    
    return streak;
  },
  getAdherenceForProfile: (profileId) => {
    const meds = get().medications.filter(m => m.profileId === profileId && m.active);
    if (meds.length === 0) return 100;
    
    // Just calculate adherence for today for simplicity, or 7 days
    const today = new Date().toISOString().split('T')[0];
    const todayLogs = get().medicationLogs.filter(l => l.profileId === profileId && l.date === today && l.status === 'taken');
    
    const todaysTotal = meds.reduce((sum, m) => sum + m.timesOfDay.length, 0);
    return todaysTotal > 0 ? Math.round((todayLogs.length / todaysTotal) * 100) : 100;
  },
}), { name: 'hf-medications', storage: zustandIdbStorage })
);

// ── Appointment Store ───────────────────────────────────────

interface AppointmentState {
  appointments: Appointment[];
  initialized: boolean;
  initialize: () => Promise<void>;
  addAppointment: (apt: Appointment, syncToGoogle?: boolean) => Promise<void>;
  updateAppointment: (id: string, updates: Partial<Appointment>) => Promise<void>;
  deleteAppointment: (id: string) => Promise<void>;
  getUpcomingAppointments: () => Appointment[];
  getAppointmentsForProfile: (profileId: string) => Appointment[];
  _handleRealtimeInsert: (record: any) => void;
  _handleRealtimeUpdate: (record: any) => void;
  _handleRealtimeDelete: (oldRecord: any) => void;
}

export const useAppointmentStore = create<AppointmentState>()((set, get) => ({
  appointments: [],
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('appointments').select('*');
    if (data) {
      const mapped = data.map((d: any) => ({
        id: d.id,
        profileId: d.profile_id,
        title: d.title,
        doctorName: d.doctor_name,
        doctorId: d.doctor_id,
        hospital: d.hospital,
        location: d.location,
        type: d.type as any,
        status: d.status as any,
        dateTime: d.date_time,
        endTime: d.end_time,
        notes: d.notes,
        reminders: d.reminders || [],
        googleCalendarEventId: d.google_calendar_event_id,
        createdAt: d.created_at,
        updatedAt: d.updated_at || d.created_at
      }));
      set({ appointments: mapped, initialized: true });
    }
  },
  addAppointment: async (apt, syncToGoogle = false) => {
    let finalApt = { ...apt };
    
    // Auto-sync to Google Calendar if requested
    if (syncToGoogle) {
      try {
        const res = await fetch('/api/calendar/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: apt.title,
            description: apt.notes,
            location: apt.hospital || apt.location,
            startTime: apt.dateTime,
            endTime: apt.endTime || apt.dateTime, // fallback if no end time
          }),
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.googleCalendarEventId) {
            finalApt.googleCalendarEventId = data.googleCalendarEventId;
          }
        } else {
          console.warn('Google Calendar sync failed:', await res.text());
        }
      } catch (err) {
        console.error('Network error during Google Calendar sync:', err);
      }
    }

    set((s) => ({ appointments: [...s.appointments, finalApt] }));
    const supabase = createClient();
    await supabase.from('appointments').insert({
      id: finalApt.id,
      profile_id: finalApt.profileId,
      title: finalApt.title,
      doctor_name: finalApt.doctorName,
      doctor_id: finalApt.doctorId,
      hospital: finalApt.hospital,
      location: finalApt.location,
      type: finalApt.type,
      status: finalApt.status,
      date_time: finalApt.dateTime,
      end_time: finalApt.endTime,
      notes: finalApt.notes,
      reminders: finalApt.reminders,
      google_calendar_event_id: finalApt.googleCalendarEventId
    });
  },
  updateAppointment: async (id, updates) => {
    set((s) => ({
      appointments: s.appointments.map(a => a.id === id ? { ...a, ...updates } : a),
    }));
    const supabase = createClient();
    const dbUpdates: any = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.doctorName !== undefined) dbUpdates.doctor_name = updates.doctorName;
    if (updates.doctorId !== undefined) dbUpdates.doctor_id = updates.doctorId;
    if (updates.hospital !== undefined) dbUpdates.hospital = updates.hospital;
    if (updates.location !== undefined) dbUpdates.location = updates.location;
    if (updates.type !== undefined) dbUpdates.type = updates.type;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.dateTime !== undefined) dbUpdates.date_time = updates.dateTime;
    if (updates.endTime !== undefined) dbUpdates.end_time = updates.endTime;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.reminders !== undefined) dbUpdates.reminders = updates.reminders;
    
    await supabase.from('appointments').update(dbUpdates).eq('id', id);
  },
  deleteAppointment: async (id) => {
    set((s) => ({ appointments: s.appointments.filter(a => a.id !== id) }));
    const supabase = createClient();
    await supabase.from('appointments').delete().eq('id', id);
  },
  getUpcomingAppointments: () =>
    get().appointments
      .filter(a => a.status === 'upcoming' && new Date(a.dateTime) >= new Date())
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()),
  getAppointmentsForProfile: (profileId) =>
    get().appointments.filter(a => a.profileId === profileId),
  _handleRealtimeInsert: (record) => {
    set((s) => {
      const exists = s.appointments.some((a) => a.id === record.id);
      if (exists) return s;
      const apt = {
        id: record.id,
        profileId: record.profile_id,
        title: record.title,
        doctorName: record.doctor_name,
        doctorId: record.doctor_id,
        hospital: record.hospital,
        location: record.location,
        type: record.type,
        status: record.status,
        dateTime: record.date_time,
        endTime: record.end_time,
        notes: record.notes,
        reminders: record.reminders || [],
        googleCalendarEventId: record.google_calendar_event_id,
        createdAt: record.created_at,
        updatedAt: record.updated_at || record.created_at
      };
      return { appointments: [...s.appointments, apt] };
    });
  },
  _handleRealtimeUpdate: (record) => {
    set((s) => ({
      appointments: s.appointments.map((a) =>
        a.id === record.id ? { ...a, status: record.status, type: record.type, dateTime: record.date_time, title: record.title } : a
      ),
    }));
  },
  _handleRealtimeDelete: (oldRecord) => {
    set((s) => ({ appointments: s.appointments.filter((a) => a.id !== oldRecord.id) }));
  },
}));

// ── Prescription Store ──────────────────────────────────────

interface PrescriptionState {
  analyses: PrescriptionAnalysis[];
  initialized: boolean;
  initialize: () => Promise<void>;
  analyzeAndAddPrescription: (imageUrl: string, base64Data: string, mimeType: string, profileId: string, documentId?: string) => Promise<PrescriptionAnalysis>;
}

export const usePrescriptionStore = create<PrescriptionState>()((set, get) => ({
  analyses: [],
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('prescription_analyses').select('*').order('created_at', { ascending: false });
    if (data) {
      set({
        analyses: data.map((d: any) => ({
          id: d.id,
          profileId: d.profile_id,
          documentId: d.document_id,
          imageUrl: d.image_url,
          doctorName: d.doctor_name,
          date: d.date,
          medicines: d.medicines,
          aiNotes: d.ai_notes,
          disclaimer: d.disclaimer,
          createdAt: d.created_at,
          updatedAt: d.updated_at
        })),
        initialized: true
      });
    } else {
      set({ initialized: true });
    }
  },
  analyzeAndAddPrescription: async (imageUrl, base64Data, mimeType, profileId, documentId) => {
    // We pass base64Data and let the Server Action handle Gemini, insertion, Gamification XP, and revalidation.
    const result = await extractPrescriptionWithAI(base64Data, mimeType, profileId, documentId);
    
    if (!result.success || !result.analysis) {
      throw new Error(result.error || 'Failed to analyze prescription');
    }
    
    const newAnalysis: PrescriptionAnalysis = {
      id: result.analysis.id,
      profileId: result.analysis.profile_id,
      documentId: result.analysis.document_id || undefined,
      imageUrl: result.analysis.image_url,
      doctorName: result.analysis.doctor_name || undefined,
      date: result.analysis.date,
      medicines: result.analysis.medicines,
      aiNotes: result.analysis.ai_notes || undefined,
      disclaimer: result.analysis.disclaimer || '',
      createdAt: result.analysis.created_at,
      updatedAt: result.analysis.updated_at
    };
    
    set((s) => ({ analyses: [newAnalysis, ...s.analyses] }));
    
    return newAnalysis;
  }
}));

// ── Pregnancy Store ─────────────────────────────────────────

interface PregnancyState {
  pregnancy: PregnancyProfile | null;
  initialized: boolean;
  initialize: () => Promise<void>;
  setPregnancy: (p: PregnancyProfile) => Promise<void>;
  addKickCount: (kick: PregnancyProfile['kickCounts'][0]) => Promise<void>;
  addWeightEntry: (entry: PregnancyProfile['weightLog'][0]) => Promise<void>;
  createPregnancy: (profileId: string, dueDate: string, lastPeriodDate?: string) => Promise<void>;
  loadForProfile: (profileId: string) => Promise<void>;
}

export const usePregnancyStore = create<PregnancyState>()((set, get) => ({
  pregnancy: null,
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    
    // We should ideally fetch the pregnancy for the currently selected profile,
    // but the store initialization might happen before a profile is selected.
    // Fetch all pregnancies the user has access to (RLS restricts to family)
    const { data: pregData } = await supabase.from('pregnancy_profiles').select('*').order('created_at', { ascending: false });
    
    if (pregData && pregData.length > 0) {
      // Find the one for the selected profile if any, else default to first
      const { selectedProfileId } = useProfileStore.getState();
      const p = pregData.find((p: any) => p.profile_id === selectedProfileId) || pregData[0];
      const pregnancyId = p.id;
      
      const { data: weightData } = await supabase.from('pregnancy_weight_logs').select('*').eq('pregnancy_id', pregnancyId);
      const { data: kickData } = await supabase.from('pregnancy_kick_counts').select('*').eq('pregnancy_id', pregnancyId);
      
      set({
        pregnancy: {
          id: p.id,
          profileId: p.profile_id,
          dueDate: p.due_date,
          lastPeriodDate: p.last_period_date,
          currentWeek: p.current_week,
          trimester: p.trimester as any,
          supplements: p.supplements || [],
          milestones: p.milestones || [],
          weightLog: (weightData || []).map((w: any) => ({
            id: w.id,
            date: w.date,
            weight: w.weight,
            unit: w.unit as any
          })),
          kickCounts: (kickData || []).map((k: any) => ({
            id: k.id,
            date: k.date,
            startTime: k.start_time,
            endTime: k.end_time,
            count: k.count
          })),
          createdAt: p.created_at,
          updatedAt: p.updated_at
        },
        initialized: true
      });
    } else {
      set({ initialized: true });
    }
  },
  loadForProfile: async (profileId: string) => {
    const supabase = createClient();
    const { data: pregData } = await supabase.from('pregnancy_profiles').select('*').eq('profile_id', profileId).order('created_at', { ascending: false }).limit(1);
    
    if (pregData && pregData.length > 0) {
      const p = pregData[0];
      const pregnancyId = p.id;
      
      const { data: weightData } = await supabase.from('pregnancy_weight_logs').select('*').eq('pregnancy_id', pregnancyId);
      const { data: kickData } = await supabase.from('pregnancy_kick_counts').select('*').eq('pregnancy_id', pregnancyId);
      
      set({
        pregnancy: {
          id: p.id,
          profileId: p.profile_id,
          dueDate: p.due_date,
          lastPeriodDate: p.last_period_date,
          currentWeek: p.current_week,
          trimester: p.trimester as any,
          supplements: p.supplements || [],
          milestones: p.milestones || [],
          weightLog: (weightData || []).map((w: any) => ({
            id: w.id,
            date: w.date,
            weight: w.weight,
            unit: w.unit as any
          })),
          kickCounts: (kickData || []).map((k: any) => ({
            id: k.id,
            date: k.date,
            startTime: k.start_time,
            endTime: k.end_time,
            count: k.count
          })),
          createdAt: p.created_at,
          updatedAt: p.updated_at
        }
      });
    } else {
      set({ pregnancy: null });
    }
  },
  setPregnancy: async (p) => {
    set({ pregnancy: p });
    const supabase = createClient();
    await supabase.from('pregnancy_profiles').upsert({
      id: p.id,
      profile_id: p.profileId,
      due_date: p.dueDate,
      last_period_date: p.lastPeriodDate,
      current_week: p.currentWeek,
      trimester: p.trimester,
      supplements: p.supplements,
      milestones: p.milestones
    });
  },
  addKickCount: async (kick) => {
    set((s) => s.pregnancy ? {
      pregnancy: { ...s.pregnancy, kickCounts: [...s.pregnancy.kickCounts, kick] },
    } : s);
    const s = get();
    if (!s.pregnancy) return;
    const supabase = createClient();
    await supabase.from('pregnancy_kick_counts').insert({
      id: kick.id,
      pregnancy_id: s.pregnancy.id,
      date: kick.date,
      start_time: kick.startTime,
      end_time: kick.endTime,
      count: kick.count
    });
  },
  createPregnancy: async (profileId, dueDate, lastPeriodDate) => {
    const supabase = createClient();
    const id = crypto.randomUUID();
    
    // Calculate current week
    const now = new Date();
    const due = new Date(dueDate);
    // standard pregnancy is 40 weeks (280 days). 
    // Conception approx 38 weeks before due date, LMP 40 weeks before due date.
    // Days remaining = due - now
    const daysRemaining = Math.max(0, Math.floor((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    const daysPregnant = 280 - daysRemaining;
    const currentWeek = Math.max(1, Math.min(40, Math.floor(daysPregnant / 7)));
    let trimester: 1 | 2 | 3 = 1;
    if (currentWeek > 27) trimester = 3;
    else if (currentWeek > 13) trimester = 2;

    const fallbackLmp = new Date(due.getTime() - 280 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const finalLmp = lastPeriodDate || fallbackLmp;

    const newPregnancy: PregnancyProfile = {
      id,
      profileId,
      dueDate,
      lastPeriodDate: finalLmp,
      currentWeek,
      trimester,
      supplements: [],
      milestones: [],
      weightLog: [],
      kickCounts: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    set({ pregnancy: newPregnancy });

    await supabase.from('pregnancy_profiles').insert({
      id,
      profile_id: profileId,
      due_date: dueDate,
      last_period_date: finalLmp,
      current_week: currentWeek,
      trimester: trimester,
      supplements: [],
      milestones: []
    });
  },
  addWeightEntry: async (entry) => {
    set((s) => s.pregnancy ? {
      pregnancy: { ...s.pregnancy, weightLog: [...s.pregnancy.weightLog, entry] },
    } : s);
    const s = get();
    if (!s.pregnancy) return;
    const supabase = createClient();
    await supabase.from('pregnancy_weight_logs').insert({
      id: entry.id,
      pregnancy_id: s.pregnancy.id,
      date: entry.date,
      weight: entry.weight,
      unit: entry.unit
    });
  },
}));

// ── Activity Store ──────────────────────────────────────────

interface ActivityState {
  activities: ActivityItem[];
  initialized: boolean;
  initialize: () => Promise<void>;
  addActivity: (activity: ActivityItem) => Promise<void>;
}

export const useActivityStore = create<ActivityState>()((set, get) => ({
  activities: [],
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('activities').select('*, patient_profiles(name)').order('timestamp', { ascending: false }).limit(20);
    if (data) {
      set({
        activities: data.map((d: any) => ({
          id: d.id,
          profileId: d.profile_id,
          profileName: d.patient_profiles?.name,
          familyId: '', // implied by profile
          type: d.type,
          title: d.title,
          description: d.description,
          metadata: d.metadata,
          createdAt: d.timestamp,
          updatedAt: d.timestamp,
        })),
        initialized: true
      });
    } else {
      set({ initialized: true });
    }
  },
  addActivity: async (activity) => {
    set((s) => ({ activities: [activity, ...s.activities] }));
    if (!activity.profileId) return;
    const supabase = createClient();
    await supabase.from('activities').insert({
      id: activity.id,
      profile_id: activity.profileId,
      type: activity.type,
      title: activity.title,
      description: activity.description || '',
      metadata: activity.metadata || {}
    });
  },
}));

// ── Notification Store ──────────────────────────────────────

interface NotificationState {
  notifications: Notification[];
  initialized: boolean;
  unreadCount: number;
  initialize: () => Promise<void>;
  addNotification: (n: Notification) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  initialized: false,
  get unreadCount() {
    return get().notifications.filter(n => !n.read).length;
  },
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('notifications').select('*').order('timestamp', { ascending: false });
    if (data) {
      set({
        notifications: data.map((d: any) => ({
          id: d.id,
          type: d.type,
          title: d.title,
          message: d.message,
          read: d.is_read,
          timestamp: d.timestamp,
          actionUrl: d.action_url
        })),
        initialized: true
      });
    } else {
      set({ initialized: true });
    }
  },
  addNotification: async (n) => {
    set((s) => ({ notifications: [n, ...s.notifications] }));
    const supabase = createClient();
    const familyId = useFamilyStore.getState().family?.id;
    if (!familyId) return;
    await supabase.from('notifications').insert({
      id: n.id,
      family_id: familyId,
      type: n.type,
      title: n.title,
      message: n.message,
      action_url: n.actionUrl
    });
  },
  markAsRead: async (id) => {
    set((s) => ({
      notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n),
    }));
    const supabase = createClient();
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  },
  markAllAsRead: async () => {
    set((s) => ({
      notifications: s.notifications.map(n => ({ ...n, read: true })),
    }));
    const familyId = useFamilyStore.getState().family?.id;
    if (!familyId) return;
    const supabase = createClient();
    await supabase.from('notifications').update({ is_read: true }).eq('family_id', familyId);
  },
  clearAll: async () => {
    set({ notifications: [] });
    const familyId = useFamilyStore.getState().family?.id;
    if (!familyId) return;
    const supabase = createClient();
    await supabase.from('notifications').delete().eq('family_id', familyId);
  },
}));

// ── AI Store ────────────────────────────────────────────────

interface AIState {
  conversations: AIConversation[];
  currentConversationId: string | null;
  addConversation: (conv: AIConversation) => void;
  addMessage: (conversationId: string, message: AIConversation['messages'][0]) => void;
  setCurrentConversation: (id: string | null) => void;
}

export const useAIStore = create<AIState>()(
  persist(
    (set) => ({
      conversations: mockAIConversations as AIConversation[],
      currentConversationId: null,
      addConversation: (conv) => set((s) => ({ conversations: [conv, ...s.conversations] })),
      addMessage: (conversationId, message) =>
        set((s) => ({
          conversations: s.conversations.map(c =>
            c.id === conversationId
              ? { ...c, messages: [...c.messages, message], updatedAt: new Date().toISOString() }
              : c
          ),
        })),
      setCurrentConversation: (id) => set({ currentConversationId: id }),
    }),
    { name: 'hf-ai' }
  )
);

// ── UI Store ────────────────────────────────────────────────

interface UIState {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>()((set) => ({
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
}));

// ── Vaccination Store ───────────────────────────────────────

interface VaccinationState {
  vaccinations: Vaccination[];
  initialized: boolean;
  initialize: () => Promise<void>;
  getVaccinationsForProfile: (profileId: string) => Vaccination[];
  markAsCompleted: (id: string, date: string, hospital?: string) => Promise<void>;
}

export const useVaccinationStore = create<VaccinationState>()((set, get) => ({
  vaccinations: [],
  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    const supabase = createClient();
    const { data } = await supabase.from('vaccinations').select('*');
    if (data) {
      const mapped = data.map((d: any) => ({
        id: d.id,
        profileId: d.profile_id,
        name: d.name,
        targetAge: d.target_age,
        dueDate: d.due_date,
        status: d.status,
        completedDate: d.completed_date,
        hospital: d.hospital,
        createdAt: d.created_at,
        updatedAt: d.updated_at
      }));
      set({ vaccinations: mapped, initialized: true });
    }
  },
  getVaccinationsForProfile: (profileId) =>
    get().vaccinations.filter((v) => v.profileId === profileId).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
  markAsCompleted: async (id, date, hospital) => {
    set((s) => ({
      vaccinations: s.vaccinations.map((v) =>
        v.id === id
          ? { ...v, status: 'completed', completedDate: date, hospital, updatedAt: new Date().toISOString() }
          : v
      ),
    }));
    const supabase = createClient();
    await supabase.from('vaccinations').update({
      status: 'completed',
      completed_date: date,
      hospital: hospital
    }).eq('id', id);
  },
}));

// ── Health Intelligence Store ───────────────────────────────

interface HealthIntelligenceState {
  metrics: HealthMetric[];
  radiologyReports: RadiologyReport[];
  initialized: boolean;
  initialize: () => Promise<void>;
  getMetricsForProfile: (profileId: string, type?: HealthMetricType) => HealthMetric[];
  getFamilyHealthScore: (profileId: string) => number;
  addMetric: (metric: HealthMetric) => Promise<void>;
  addRadiologyReport: (report: RadiologyReport) => Promise<void>;
}

export const useHealthIntelligenceStore = create<HealthIntelligenceState>()(
  (set, get) => ({
    metrics: [],
    radiologyReports: [],
    initialized: false,
    initialize: async () => {
      if (get().initialized) return;
      const supabase = createClient();
      const { data, error } = await supabase.from('health_metrics').select('*');
      if (data) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          profileId: d.profile_id,
          type: d.type as any,
          value: d.value,
          unit: d.unit,
          date: d.date,
          trend: d.trend as any,
          interpretation: d.interpretation,
          createdAt: d.created_at,
          updatedAt: d.updated_at
        }));
        set({ metrics: mapped });
      }
      
      const { data: radData } = await supabase.from('radiology_reports').select('*');
      if (radData) {
        const mappedRads = radData.map((d: any) => ({
          id: d.id,
          profileId: d.profile_id,
          reportType: d.report_type,
          clinicalIndication: d.clinical_indication,
          findings: d.findings,
          impression: d.impression,
          severity: d.severity,
          date: d.date,
          sourceDocumentId: d.source_document_id,
          createdAt: d.created_at,
          updatedAt: d.updated_at
        }));
        set({ radiologyReports: mappedRads });
      }

      set({ initialized: true });
    },
    getMetricsForProfile: (profileId, type) =>
      get().metrics.filter((m) => m.profileId === profileId && (!type || m.type === type)).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    getFamilyHealthScore: (profileId) => {
      // Algorithm for Family Health Score out of 100
      let baseScore = 100;
      
      // Deduct points for active conditions
      const { profiles } = useProfileStore.getState();
      const profile = profiles.find(p => p.id === profileId);
      if (profile) {
        const activeConditions = profile.conditions.filter(c => c.status === 'active');
        baseScore -= activeConditions.length * 5;
      }

      // Deduct points for deteriorating trends
      const profileMetrics = get().metrics.filter(m => m.profileId === profileId);
      const deterioratingCount = profileMetrics.filter(m => m.trend === 'deteriorating').length;
      baseScore -= deterioratingCount * 8;
      
      // Gamification: Adherence and Streaks
      const { getAdherenceForProfile, getStreakForProfile } = useMedicationStore.getState();
      const adherence = getAdherenceForProfile(profileId);
      const streak = getStreakForProfile(profileId);
      
      if (adherence < 50) baseScore -= 10;
      else if (adherence < 80) baseScore -= 5;
      else if (adherence === 100) baseScore += 5;
      
      if (streak >= 3) baseScore += 2;
      if (streak >= 7) baseScore += 3; // +5 total for a week
      if (streak >= 30) baseScore += 5; // +10 total for a month

      // Ensure score is within [0, 100]
      return Math.max(0, Math.min(100, baseScore));
    },
    addMetric: async (metric) => {
      // Optimistic UI update
      set((s) => ({ metrics: [...s.metrics, metric] }));
      
      // Sync to Supabase Postgres
      const supabase = createClient();
      await supabase.from('health_metrics').insert({
        id: metric.id,
        profile_id: metric.profileId,
        type: metric.type,
        value: metric.value,
        unit: metric.unit,
        date: metric.date,
        trend: metric.trend,
        interpretation: metric.interpretation,
      });
    },
    addRadiologyReport: async (report) => {
      set((s) => ({ radiologyReports: [...s.radiologyReports, report] }));
      
      const supabase = createClient();
      await supabase.from('radiology_reports').insert({
        id: report.id,
        profile_id: report.profileId,
        report_type: report.reportType,
        clinical_indication: report.clinicalIndication,
        findings: report.findings,
        impression: report.impression,
        severity: report.severity,
        date: report.date,
        source_document_id: report.sourceDocumentId,
      });
    },
  })
);

// ── Discharge Care Store ────────────────────────────────────

interface DischargeState {
  carePlans: DischargeCareplan[];
  initialized: boolean;
  initialize: () => Promise<void>;
  addCarePlan: (plan: DischargeCareplan) => Promise<void>;
  getPlansForProfile: (profileId: string) => DischargeCareplan[];
}

export const useDischargeStore = create<DischargeState>()(
  (set, get) => ({
    carePlans: [],
    initialized: false,
    initialize: async () => {
      if (get().initialized) return;
      const supabase = createClient();
      const { data } = await supabase.from('discharge_care_plans').select('*');
      if (data) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          profileId: d.profile_id,
          diagnosis: d.diagnosis,
          procedureDone: d.procedure_done,
          dischargeDate: d.discharge_date,
          carePlan: d.care_plan || [],
          medications: d.medications || [],
          emergencySigns: d.emergency_signs || [],
          followUpDate: d.follow_up_date,
          followUpDoctor: d.follow_up_doctor,
          dietaryAdvice: d.dietary_advice,
          activityRestrictions: d.activity_restrictions,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        }));
        set({ carePlans: mapped, initialized: true });
      }
    },
    addCarePlan: async (plan) => {
      set((s) => ({ carePlans: [...s.carePlans, plan] }));
      const supabase = createClient();
      await supabase.from('discharge_care_plans').insert({
        id: plan.id,
        profile_id: plan.profileId,
        diagnosis: plan.diagnosis,
        procedure_done: plan.procedureDone,
        discharge_date: plan.dischargeDate,
        care_plan: plan.carePlan,
        medications: plan.medications,
        emergency_signs: plan.emergencySigns,
        follow_up_date: plan.followUpDate,
        follow_up_doctor: plan.followUpDoctor,
        dietary_advice: plan.dietaryAdvice,
        activity_restrictions: plan.activityRestrictions,
      });
    },
    getPlansForProfile: (profileId) =>
      get().carePlans.filter((p) => p.profileId === profileId),
  })
);

// ── Milestone Store ─────────────────────────────────────────

interface MilestoneState {
  achievements: MilestoneAchievement[];
  initialized: boolean;
  initialize: () => Promise<void>;
  addAchievement: (achievement: MilestoneAchievement) => Promise<void>;
  removeAchievement: (id: string) => Promise<void>;
  getAchievementsForProfile: (profileId: string) => MilestoneAchievement[];
}

export const useMilestoneStore = create<MilestoneState>()(
  (set, get) => ({
    achievements: [],
    initialized: false,
    initialize: async () => {
      if (get().initialized) return;
      const supabase = createClient();
      const { data } = await supabase.from('milestone_achievements').select('*');
      if (data) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          profileId: d.profile_id,
          milestoneKey: d.milestone_key,
          achievedDate: d.achieved_date,
          notes: d.notes,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        }));
        set({ achievements: mapped, initialized: true });
      }
    },
    addAchievement: async (achievement) => {
      set((s) => ({ achievements: [...s.achievements, achievement] }));
      const supabase = createClient();
      await supabase.from('milestone_achievements').insert({
        id: achievement.id,
        profile_id: achievement.profileId,
        milestone_key: achievement.milestoneKey,
        achieved_date: achievement.achievedDate,
        notes: achievement.notes,
      });
    },
    removeAchievement: async (id) => {
      set((s) => ({ achievements: s.achievements.filter((a) => a.id !== id) }));
      const supabase = createClient();
      await supabase.from('milestone_achievements').delete().eq('id', id);
    },
    getAchievementsForProfile: (profileId) =>
      get().achievements.filter((a) => a.profileId === profileId),
  })
);

// ── Re-export New Stores ────────────────────────────────────

export { useDoctorStore } from './doctors';
export * from './hospitals';
export * from './growth';
export { useVisitStore } from './visits';
export { useFitnessStore } from './fitness';
export { useInsuranceStore } from './insurance';
export { useMedicationInventoryStore } from './medication-inventory';
