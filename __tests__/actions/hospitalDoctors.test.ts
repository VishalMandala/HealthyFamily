import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getHospitalDoctors, addDoctorToHospital } from '@/app/actions/hospitalDoctors';
import { createClient } from '@/lib/supabase/server';

const mockedCreateClient = vi.mocked(createClient as any);

describe('Hospital Doctors Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getHospitalDoctors', () => {
    it('should throw if unauthenticated', async () => {
      mockedCreateClient.mockReturnValueOnce({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('Not authenticated') }) },
      });
      await expect(getHospitalDoctors('hosp-1')).rejects.toThrow();
    });

    it('should retrieve doctors for a hospital', async () => {
      const mockData = [{ doctor_id: 'doc-1', doctors: { name: 'Dr. Jane' } }];
      const orderMock = vi.fn().mockResolvedValue({ data: mockData, error: null });
      const eqMock = vi.fn().mockReturnValue({ order: orderMock });
      const selectMock = vi.fn().mockReturnValue({ eq: eqMock });

      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
        from: vi.fn().mockReturnValue({ select: selectMock })
      });

      const result = await getHospitalDoctors('hosp-1');
      expect(result).toEqual(mockData);
    });
  });

  describe('addDoctorToHospital', () => {
    it('should add a doctor to a hospital successfully', async () => {
      const mockResult = { id: 'link-1', hospital_id: 'hosp-1', doctor_id: 'doc-1' };
      const singleMock = vi.fn().mockResolvedValue({ data: mockResult, error: null });
      const eqMock = vi.fn().mockReturnThis();
      const selectMock = vi.fn().mockReturnThis();

      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
        from: vi.fn().mockImplementation((table) => {
          if (table === 'doctor_hospitals') {
            return { insert: () => ({ select: () => ({ single: singleMock }) }) };
          }
          return { select: selectMock, eq: eqMock, single: singleMock };
        })
      });

      const result = await addDoctorToHospital('hosp-1', {
        name: 'Dr. Jane',
        email: 'jane@example.com',
        specialization: 'Cardiology',
        department: 'Cardiology'
      });
      expect(result.success).toBe(true);
    });
  });
});
