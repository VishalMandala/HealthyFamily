import { describe, it, expect, vi, beforeEach } from 'vitest';
import { bookVirtualAppointment, getTelemedicineAppointments } from '@/app/actions/telemedicine';
import { createClient } from '@/lib/supabase/server';

// The createClient function is mocked globally in vitest.setup.ts
// We can use vi.mocked to get the typed mock
const mockedCreateClient = vi.mocked(createClient as any);

describe('Telemedicine Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getTelemedicineAppointments', () => {
    it('should throw an error if the user is not authenticated', async () => {
      // Override the default mock to simulate an unauthenticated user
      mockedCreateClient.mockReturnValueOnce({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('Not authenticated') }),
        },
      });

      await expect(getTelemedicineAppointments()).rejects.toThrow('Not authenticated');
    });

    it('should fetch and return virtual appointments', async () => {
      const mockAppointments = [{ id: '1', type: 'virtual', status: 'scheduled' }];
      
      const selectMock = vi.fn().mockReturnThis();
      const eqMock = vi.fn().mockReturnThis();
      const orderMock = vi.fn().mockResolvedValue({ data: mockAppointments, error: null });

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'mock-user' } }, error: null }),
        },
        from: vi.fn().mockReturnValue({
          select: selectMock,
          eq: eqMock,
          order: orderMock
        }),
      });

      const result = await getTelemedicineAppointments();
      
      expect(result).toEqual(mockAppointments);
    });
  });

  describe('bookVirtualAppointment', () => {
    it('should successfully book an appointment and return a meeting link', async () => {
      const mockInsertData = { id: 'test-appt-123' };
      
      const insertMock = vi.fn().mockReturnThis();
      const selectMock = vi.fn().mockReturnThis();
      const singleMock = vi.fn().mockResolvedValue({ data: mockInsertData, error: null });

      const updateMock = vi.fn().mockReturnThis();
      const eqMockUpdate = vi.fn().mockResolvedValue({ error: null });

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'mock-user' } }, error: null }),
        },
        from: vi.fn().mockImplementation((table) => {
          if (table === 'appointments') {
            // We need to return an object that can handle both the insert chain and the update chain
            return {
              insert: () => ({
                select: () => ({
                  single: singleMock
                })
              }),
              update: updateMock,
              eq: eqMockUpdate
            };
          }
        }),
      });

      // Just to satisfy the update chain in the test
      updateMock.mockReturnValue({ eq: eqMockUpdate });

      const result = await bookVirtualAppointment({
        profileId: 'prof-1',
        doctorId: 'doc-1',
        doctorName: 'Dr. Test',
        dateTime: '2026-06-30T10:00:00Z',
        endTime: '2026-06-30T10:30:00Z',
        reason: 'Consultation'
      });

      expect(result.meeting_link).toBe('/telemedicine/test-appt-123');
    });
  });
});
