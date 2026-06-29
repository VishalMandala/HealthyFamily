import { describe, it, expect, vi, beforeEach } from 'vitest';
import { submitRating, getEntityRatings, getEntityAverageRating } from '@/app/actions/ratings';
import { createClient } from '@/lib/supabase/server';

const mockedCreateClient = vi.mocked(createClient as any);

describe('Ratings Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('submitRating', () => {
    it('should throw if not authenticated', async () => {
      mockedCreateClient.mockReturnValueOnce({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('Not authenticated') }) },
      });

      await expect(submitRating({ appointmentId: '1', rating: 5, entityType: 'doctor', entityId: 'doc-1' })).rejects.toThrow();
    });

    it('should submit a rating successfully', async () => {
      const mockRating = { id: 'rating-1', rating: 5 };
      const singleMock = vi.fn().mockResolvedValue({ data: mockRating, error: null });
      const eqMock = vi.fn().mockReturnThis();
      const selectMock = vi.fn().mockReturnThis();

      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
        from: vi.fn().mockImplementation((table) => {
          if (table === 'ratings') {
            const getRatingsMock = vi.fn().mockResolvedValue({ data: [{ rating: 5 }], error: null });
            const eqGetMock = vi.fn().mockReturnValue({ eq: getRatingsMock });
            return { 
              insert: () => ({ select: () => ({ single: singleMock }) }),
              select: () => ({ eq: () => ({ eq: getRatingsMock }) })
            };
          }
          return { update: () => ({ eq: eqMock }), select: selectMock, eq: eqMock, single: singleMock };
        }),
      });

      const result = await submitRating({ appointmentId: '1', rating: 5, entityType: 'doctor', entityId: 'doc-1' });
      expect(result.success).toBe(true);
    });
  });

  describe('getEntityRatings', () => {
    it('should return ratings for an entity', async () => {
      const mockRatings = [{ id: '1', rating: 5, comment: 'Great!' }];
      
      const orderMock = vi.fn().mockResolvedValue({ data: mockRatings, error: null });
      const eqMock = vi.fn().mockReturnValue({ order: orderMock });

      mockedCreateClient.mockReturnValue({
        from: vi.fn().mockReturnValue({ select: () => ({ eq: () => ({ eq: eqMock }) }) })
      });

      const result = await getEntityRatings('doctor', 'doc-1');
      expect(result).toEqual(mockRatings);
    });
  });
});
