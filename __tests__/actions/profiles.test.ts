import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPatientProfile, updatePatientProfile } from '@/app/actions/profiles';
import { createClient } from '@/lib/supabase/server';

const mockedCreateClient = vi.mocked(createClient as any);

describe('Profiles Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createPatientProfile', () => {
    it('should throw an error if the user is not authenticated', async () => {
      mockedCreateClient.mockReturnValueOnce({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('Not authenticated') }),
        },
      });

      await expect(createPatientProfile('family-1', {
        name: 'Jane Doe',
        date_of_birth: '1990-01-01',
        gender: 'female',
        blood_group: 'O+'
      })).rejects.toThrow();
    });

    it('should create a profile successfully', async () => {
      const mockInsertData = { id: 'prof-123', name: 'Jane Doe' };
      
      const insertMock = vi.fn().mockReturnThis();
      const selectMock = vi.fn().mockReturnThis();
      const singleMock = vi.fn().mockResolvedValue({ data: mockInsertData, error: null });

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'mock-user' } }, error: null }),
        },
        from: vi.fn().mockReturnValue({
          insert: () => ({
            select: () => ({
              single: singleMock
            })
          })
        }),
      });

      const result = await createPatientProfile('family-1', {
        name: 'Jane Doe',
        date_of_birth: '1990-01-01',
        gender: 'female',
        blood_group: 'O+'
      });

      expect(result.id).toBe('prof-123');
    });
  });
});
