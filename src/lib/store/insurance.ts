import { create } from 'zustand';
import { HealthInsurancePolicy, PolicyType } from '../types';
import { useFamilyStore } from './index';

interface InsuranceState {
  policies: HealthInsurancePolicy[];
  loading: boolean;
  error: string | null;

  initialize: () => Promise<void>;
  addPolicy: (policy: Partial<HealthInsurancePolicy>) => Promise<void>;
  updatePolicy: (policy: Partial<HealthInsurancePolicy> & { id: string }) => Promise<void>;
  deletePolicy: (policyId: string) => Promise<void>;
  getPoliciesForProfile: (profileId: string) => HealthInsurancePolicy[];
}

export const useInsuranceStore = create<InsuranceState>((set, get) => ({
  policies: [],
  loading: false,
  error: null,

  initialize: async () => {
    const familyId = useFamilyStore.getState().family?.id;
    if (!familyId) return;

    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/insurance');
      if (!res.ok) throw new Error('Failed to load insurance policies');
      const data = await res.json();
      set({ policies: data.policies || [], loading: false });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  addPolicy: async (policyData) => {
    const familyId = useFamilyStore.getState().family?.id;
    if (!familyId) throw new Error('No active family');

    try {
      const res = await fetch('/api/insurance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...policyData, familyId }),
      });
      if (!res.ok) throw new Error('Failed to add policy');
      const data = await res.json();
      set((state) => ({ policies: [...state.policies, data.policy] }));
    } catch (err: any) {
      throw err;
    }
  },

  updatePolicy: async (policyData) => {
    try {
      const res = await fetch('/api/insurance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policyData),
      });
      if (!res.ok) throw new Error('Failed to update policy');
      const data = await res.json();
      set((state) => ({
        policies: state.policies.map(p => p.id === data.policy.id ? data.policy : p)
      }));
    } catch (err: any) {
      throw err;
    }
  },

  deletePolicy: async (policyId: string) => {
    try {
      const res = await fetch(`/api/insurance?id=${policyId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete policy');
      set((state) => ({ policies: state.policies.filter(p => p.id !== policyId) }));
    } catch (err: any) {
      throw err;
    }
  },

  getPoliciesForProfile: (profileId: string) => {
    return get().policies.filter(policy => 
      policy.coveredMembers?.some(m => m.profileId === profileId) || policy.primaryMemberId === profileId
    );
  }
}));
