import { describe, it, expect, vi, beforeEach } from 'vitest';
import { completePharmacyRegistration } from '@/app/actions/pharmacyRegistration';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  family: { id: 'fam-1' }
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockImplementation((table) => {
      if (table === 'families') return {
        select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ limit: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: mocks.family, error: null }) }) }) }),
        insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: mocks.family, error: null }) }) })
      };
      if (table === 'pharmacies') return {
        insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'pharm-1' }, error: null }) }) })
      };
      if (table === 'pharmacy_staff') {
        return {
          insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'phm-1' }, error: null }) }) })
        };
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Pharmacy Registration Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('completePharmacyRegistration', () => {
    it('should complete pharmacy registration', async () => {
      const result = await completePharmacyRegistration({ name: 'Health Pharmacy' }, 'u1', 'John Doe');
      expect(result.pharmacy).toBeDefined();
    });
  });
});
