import { describe, it, expect, vi, beforeEach } from 'vitest';
import { updateContentStatus } from '@/app/actions/admin-content';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  user: { id: 'u1' } as any
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockImplementation((table) => {
      if (table === 'users') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: { is_admin: mocks.isAdmin }, error: null })) }) }) };
      }
      return { update: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) }) };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Content Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
    mocks.user = { id: 'u1' };
  });

  describe('updateContentStatus', () => {
    it('should update content status', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await updateContentStatus('cont-1', 'published');
      expect(result.success).toBe(true);
    });
  });
});
