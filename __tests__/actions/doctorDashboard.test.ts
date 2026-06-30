import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getDoctorDashboardStats, getAppointments, scheduleAppointment, updateAppointmentStatus } from '@/app/actions/doctorDashboard';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  user: { id: 'u1' } as any,
  doctor: { id: 'doc-1', name: 'Dr. John' },
  appointments: [{ id: 'app-1', status: 'scheduled', date_time: '2023-10-10T10:00:00.000Z' }],
  patients: [{ id: 'pat-1', name: 'Jane Doe' }]
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockImplementation(() => Promise.resolve({ data: { user: mocks.user }, error: null })) },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'doctors') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: mocks.doctor, error: null })) }) }) };
      }
      if (table === 'patient_profiles') {
        const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(), single: vi.fn().mockReturnThis() };
        (chain as any).then = (resolve: any) => resolve({ data: { family_id: 'fam-1', name: 'Patient' }, count: 1, error: null });
        return chain;
      }
      if (table === 'ratings') {
        const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() };
        (chain as any).then = (resolve: any) => resolve({ data: [{ rating: 5 }], error: null });
        return chain;
      }
      if (table === 'appointments') {
        const chain = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          gte: vi.fn().mockReturnThis(),
          lte: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'app-2' }, error: null }) }) }),
          update: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ error: null }) }) })
        };
        (chain as any).then = (resolve: any) => resolve({ data: mocks.appointments, error: null });
        return chain;
      }
      if (table === 'family_doctors') {
        const chain = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis()
        };
        (chain as any).then = (resolve: any) => resolve({ data: [], error: null });
        return chain;
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Doctor Dashboard Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { id: 'u1' };
  });

  describe('getDoctorDashboardStats', () => {
    it('should return doctor dashboard stats', async () => {
      const result = await getDoctorDashboardStats();
      expect(result.success).toBe(true);
    });
  });

  describe('getAppointments', () => {
    it('should return appointments', async () => {
      const result = await getAppointments();
      expect(result.appointments.length).toBe(1);
    });
  });

  describe('scheduleAppointment', () => {
    it('should schedule a new appointment', async () => {
      const result = await scheduleAppointment({ profileId: 'pat-1', title: 'Consultation', date: '2026-07-01', time: '10:00', type: 'in_person' });
      expect(result.success).toBe(true);
    });
  });

  describe('updateAppointmentStatus', () => {
    it('should update appointment status', async () => {
      const result = await updateAppointmentStatus('app-1', 'completed');
      expect(result.success).toBe(true);
    });
  });

  describe('getDiagnosticCenters', () => {
    it('should fetch available diagnostic centers', async () => {
      const { getDiagnosticCenters } = await import('@/app/actions/doctorDashboard');
      const result = await getDiagnosticCenters();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('createVisitRecord', () => {
    it('should successfully create a visit record with lab tests', async () => {
      const { createVisitRecord } = await import('@/app/actions/doctorDashboard');
      
      const payload = {
        profileId: 'pat-1',
        visitDate: '2026-07-01',
        reason: 'Fever',
        diagnosis: 'Viral',
        notes: 'Take rest',
        prescriptions: [],
        testsOrdered: [
          { name: 'CBC', type: 'Blood', notes: 'Fasting', centerId: 'center-1' }
        ]
      };
      
      const result = await createVisitRecord(payload);
      expect(result.success).toBe(true);
    });
  });
});
