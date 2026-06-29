import { describe, it, expect, vi, beforeEach } from 'vitest';
import { updateEntityVerificationStatus } from '@/app/actions/admin-approvals';
import { createClient } from '@/lib/supabase/server';

vi.mock('@/lib/supabase/client', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'admins') return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: { role: 'admin' }, error: null }) }) };
      return { update: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ error: null }) }) }) };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Approvals Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('updateEntityVerificationStatus', () => {
    it('should update verification status', async () => {
      // Mock verifyAdminAccess internal call (by mocking supabase)
      const eqAdminMock = vi.fn().mockResolvedValue({ data: { role: 'admin' }, error: null });
      const selectAdminMock = vi.fn().mockReturnValue({ eq: eqAdminMock });

      const eqUpdateMock = vi.fn().mockResolvedValue({ error: null });
      const updateMock = vi.fn().mockReturnValue({ eq: eqUpdateMock });

      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
        from: vi.fn().mockImplementation((table) => {
          if (table === 'admins') return { select: selectAdminMock };
          return { update: updateMock };
        })
      });

      const result = await updateEntityVerificationStatus('doctor', 'doc-1', 'approved');
      expect(result.success).toBe(true);
    });
  });
});
