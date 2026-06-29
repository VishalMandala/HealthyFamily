import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getHospitalAppointments, getHospitalFilterOptions } from '@/app/actions/hospitalSchedule';
import { createClient } from '@/lib/supabase/server';

const mockedCreateClient = vi.mocked(createClient as any);

describe('Hospital Schedule Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getHospitalAppointments', () => {
    it('should return appointments for a hospital', async () => {
      const mockAppointments = [{ id: 'appt-1', status: 'scheduled', doctor_id: 'doc-1' }];
      
      const apptChain: any = {};
      const apptThenable = Promise.resolve({ data: mockAppointments, error: null });
      apptChain.in = vi.fn().mockReturnValue(apptChain);
      apptChain.order = vi.fn().mockReturnValue(apptChain);
      apptChain.gte = vi.fn().mockReturnValue(apptChain);
      apptChain.lte = vi.fn().mockReturnValue(apptChain);
      apptChain.then = apptThenable.then.bind(apptThenable);

      const dhChain: any = {};
      const dhThenable = Promise.resolve({ data: [{ doctor_id: 'doc-1', department: 'Cardiology', doctor: { name: 'Dr. Jane' } }], error: null });
      dhChain.eq = vi.fn().mockReturnValue(dhChain);
      dhChain.then = dhThenable.then.bind(dhThenable);

      mockedCreateClient.mockReturnValue({
        from: vi.fn().mockImplementation((table) => {
          if (table === 'doctor_hospitals') return { select: () => dhChain };
          if (table === 'appointments') return { select: () => apptChain };
          return { select: vi.fn().mockReturnThis() };
        })
      });

      const result = await getHospitalAppointments('hosp-1', { dateStart: '2023-01-01', department: 'Cardiology' });
      expect(result[0]).toMatchObject({ id: 'appt-1', status: 'scheduled', doctor_name: 'Dr. Jane', department: 'Cardiology' });
    });
  });

  describe('getHospitalFilterOptions', () => {
    it('should return unique departments and doctors', async () => {
      const dhChain: any = {};
      const dhThenable = Promise.resolve({ 
        data: [
          { doctor_id: 'doc-1', department: 'Cardiology', doctor: { name: 'Dr. Jane' } },
          { doctor_id: 'doc-2', department: 'Neurology', doctor: { name: 'Dr. John' } },
          { doctor_id: 'doc-3', department: 'Cardiology', doctor: { name: 'Dr. Smith' } }
        ], 
        error: null 
      });
      dhChain.eq = vi.fn().mockReturnValue(dhChain);
      dhChain.then = dhThenable.then.bind(dhThenable);

      mockedCreateClient.mockReturnValue({
        from: vi.fn().mockImplementation((table) => {
          if (table === 'doctor_hospitals') return { select: () => dhChain };
          return { select: vi.fn().mockReturnThis() };
        })
      });

      const result = await getHospitalFilterOptions('hosp-1');
      expect(result.departments).toEqual(['Cardiology', 'Neurology']);
      expect(result.doctors.length).toBe(3);
      expect(result.doctors[0].name).toBe('Dr. Jane');
    });
  });
});
