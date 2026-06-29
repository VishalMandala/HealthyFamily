import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getPlatformHospitals, createPlatformHospital } from '@/app/actions/admin-hospitals';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  user: { id: 'u1' } as any,
  hospitals: [{ id: 'hosp-1', name: 'General Hospital' }]
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockImplementation((table) => {
      if (table === 'users') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: { is_admin: mocks.isAdmin }, error: null })) }) }) };
      }
      if (table === 'hospitals') {
        return { 
          select: vi.fn().mockReturnValue({ order: vi.fn().mockResolvedValue({ data: mocks.hospitals, error: null }) }),
          insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: mocks.hospitals[0], error: null }) }) })
        };
      }
      if (table === 'families') {
        return {
          select: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { id: 'fam-1' }, error: null })
        };
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Hospitals Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
  });

  describe('getPlatformHospitals', () => {
    it('should return platform hospitals', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await getPlatformHospitals();
      expect(result.length).toBe(1);
    });
  });

  describe('createPlatformHospital', () => {
    it('should create a hospital', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await createPlatformHospital({ name: 'General Hospital' });
      expect(result).toBeDefined();
    });
  });
});
