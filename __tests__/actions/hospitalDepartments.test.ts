import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getHospitalDepartments } from '@/app/actions/hospitalDepartments';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  user: { id: 'u1' } as any,
  departments: [{ department: 'Cardiology' }]
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockImplementation(() => Promise.resolve({ data: { user: mocks.user }, error: null })) },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'doctor_hospitals') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: mocks.departments, error: null }) }) };
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Hospital Departments Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { id: 'u1' };
  });

  describe('getHospitalDepartments', () => {
    it('should return hospital departments', async () => {
      const result = await getHospitalDepartments('hosp-1');
      expect(result.length).toBe(1);
      expect(result[0].name).toBe('Cardiology');
    });
  });
});
