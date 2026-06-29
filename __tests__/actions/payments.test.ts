import { describe, it, expect, vi, beforeEach } from 'vitest';
import { processMockPayment } from '@/app/actions/payments';
import { createClient } from '@/lib/supabase/server';

const mockedCreateClient = vi.mocked(createClient as any);

describe('Payments Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('processMockPayment', () => {
    it('should throw an error if the user is not authenticated', async () => {
      mockedCreateClient.mockReturnValueOnce({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('Not authenticated') }),
        },
      });

      await expect(processMockPayment('appt-123')).rejects.toThrow();
    });

    it('should process payment and update appointment status successfully', async () => {
      const updateMock = vi.fn().mockReturnThis();
      const eqMock = vi.fn().mockResolvedValue({ error: null });

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'mock-user' } }, error: null }),
        },
        from: vi.fn().mockReturnValue({
          update: updateMock,
          eq: eqMock
        }),
      });

      updateMock.mockReturnValue({ eq: eqMock });

      const result = await processMockPayment('appt-123');
      
      expect(result.success).toBe(true);
      expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ payment_status: 'paid' }));
      expect(eqMock).toHaveBeenCalledWith('id', 'appt-123');
    });
  });
});
