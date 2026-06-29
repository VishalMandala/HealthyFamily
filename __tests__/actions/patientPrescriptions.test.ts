import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getActivePharmacies, forwardToPharmacy } from '@/app/actions/patientPrescriptions';
import { createClient } from '@/lib/supabase/server';

vi.mock('@/lib/encryption', () => ({
  encryptText: vi.fn((text) => text),
  decryptText: vi.fn((text) => text),
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Patient Prescriptions Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getActivePharmacies', () => {
    it('should fetch and return active pharmacies', async () => {
      const mockPharmacies = [{ id: '1', name: 'City Pharmacy' }];
      
      const selectMock = vi.fn().mockReturnThis();
      const inMock = vi.fn().mockReturnThis();
      const eqMock = vi.fn().mockReturnThis();
      const orderMock = vi.fn().mockResolvedValue({ data: mockPharmacies, error: null });

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'mock-user' } }, error: null }),
        },
        from: vi.fn().mockReturnValue({
          select: selectMock,
          eq: eqMock,
          in: inMock,
          order: orderMock
        }),
      });
      
      const result = await getActivePharmacies();
      
      expect(result).toBeDefined();
    });
  });

  describe('forwardToPharmacy', () => {
    it('should forward prescription and create a pharmacy order', async () => {
      const mockData = { 
        id: '123', 
        status: 'pending', 
        family_id: 'fam-1', 
        name: 'John',
        prescriptions_given: [{name: 'Aspirin', dosage: '10mg', frequency: 'daily'}],
        doctor_id: 'doc-1'
      };
      
      const singleMock = vi.fn().mockResolvedValue({ data: mockData, error: null });
      const eqMock = vi.fn().mockReturnThis();
      const selectMock = vi.fn().mockReturnThis();

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'mock-user' } }, error: null }),
        },
        from: vi.fn().mockImplementation((table) => {
          if (table === 'pharmacy_orders') {
            return { insert: () => ({ select: () => ({ single: singleMock }) }) };
          }
          // For all other tables (patient_profiles, family_members, visits, prescriptions), return generic chain
          return {
            select: selectMock,
            eq: eqMock,
            single: singleMock,
            update: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) })
          };
        }),
      });

      const result = await forwardToPharmacy({ visitId: 'visit-1', profileId: 'prof-1', pharmacyId: 'pharm-1' });

      expect(result.success).toBe(true);
    });
  });
});
