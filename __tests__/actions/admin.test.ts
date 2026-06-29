import { describe, it, expect, vi, beforeEach } from 'vitest';
import { verifyAdminAccess } from '@/app/actions/admin';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  user: { id: 'u1' } as any
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockImplementation(() => Promise.resolve({ data: { is_admin: mocks.isAdmin }, error: null }))
        })
      })
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
    mocks.user = { id: 'u1' };
  });

  describe('verifyAdminAccess', () => {
    it('should throw if not an admin', async () => {
      mocks.isAdmin = false;
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      await expect(verifyAdminAccess()).rejects.toThrow();
    });

    it('should return user and admin role if admin', async () => {
      mocks.isAdmin = true;
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await verifyAdminAccess();
      expect(result.id).toBe('u1');
    });
  });
});
