import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('@/lib/push/send-push', () => ({ sendWebPushNotification: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: {
    from: vi.fn().mockImplementation((table) => {
      const chain: any = {
        select: vi.fn().mockReturnThis(),
        is: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [{ id: 'b1' }], error: null }),
        insert: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: { id: 'b2' }, error: null })
      };
      return chain;
    })
  }
}));
import { getPlatformBroadcasts, createPlatformBroadcast } from '@/app/actions/admin-broadcasts';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  user: { id: 'u1' } as any,
  broadcasts: [{ id: 'bc-1', title: 'Welcome' }]
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockImplementation((table) => {
      if (table === 'users') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: { is_admin: mocks.isAdmin }, error: null })) }) }) };
      }
      if (table === 'notifications') {
        const chain: any = {};
        chain.select = vi.fn().mockReturnValue(chain);
        chain.is = vi.fn().mockReturnValue(chain);
        chain.order = vi.fn().mockResolvedValue({ data: mocks.broadcasts, error: null });
        chain.insert = vi.fn().mockReturnValue(chain);
        chain.single = vi.fn().mockResolvedValue({ data: mocks.broadcasts[0], error: null });
        return chain;
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Broadcasts Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
  });

  describe('getPlatformBroadcasts', () => {
    it('should return broadcasts', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await getPlatformBroadcasts();
      expect(result.length).toBe(1);
    });
  });

  describe('createPlatformBroadcast', () => {
    it('should create broadcast', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await createPlatformBroadcast({ title: 'Welcome', message: 'Hello' });
      expect(result.id).toBe('bc-1');
    });
  });
});
