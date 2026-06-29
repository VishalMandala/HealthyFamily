import { describe, it, expect, vi, beforeEach } from 'vitest';
import { completeDoctorRegistration } from '@/app/actions/doctorRegistration';
import { createClient } from '@/lib/supabase/server';

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: { id: 'fam-1' }, error: null })
          })
        })
      }),
      insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'doc-123' }, error: null }) }) })
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Doctor Registration Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('completeDoctorRegistration', () => {

    it('should create a doctor profile successfully', async () => {
      const mockInsertData = { id: 'doc-123', name: 'Dr. Smith' };
      
      const insertMock = vi.fn().mockReturnThis();
      const selectMock = vi.fn().mockReturnThis();
      const singleMock = vi.fn().mockResolvedValue({ data: mockInsertData, error: null });

      mockedCreateClient.mockReturnValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-123', email: 'doc@example.com' } }, error: null }),
        },
        from: vi.fn().mockReturnValue({
          insert: () => ({
            select: () => ({
              single: singleMock
            })
          })
        }),
      });

      const result = await completeDoctorRegistration({
        first_name: 'John',
        last_name: 'Smith',
        specialization: 'Cardiology',
        medical_license_number: 'LIC12345'
      });

      expect(result.id).toBe('doc-123');
    });
  });
});
