import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getHospitalProfile, updateHospitalProfile } from '@/app/actions/hospitalSettings';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  user: { id: 'u1' } as any,
  hospital: { id: 'hosp-1', name: 'City Hospital' }
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockImplementation(() => Promise.resolve({ data: { user: mocks.user }, error: null })) },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'hospitals') {
        return { 
          select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: mocks.hospital, error: null })) }) }),
          update: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ error: null }) }) })
        };
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Hospital Settings Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { id: 'u1' };
  });

  describe('getHospitalProfile', () => {
    it('should return hospital profile', async () => {
      const result = await getHospitalProfile('hosp-1');
      expect(result.name).toBe('City Hospital');
    });
  });

  describe('updateHospitalProfile', () => {
    it('should update hospital profile', async () => {
      const result = await updateHospitalProfile('hosp-1', { name: 'Metro Hospital', address: '123 Main St', phone: '555-1234' });
      expect(result.success).toBe(true);
    });
  });
});
