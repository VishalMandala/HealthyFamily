import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSystemLogs, getSystemHealth } from '@/app/actions/admin-logs';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  user: { id: 'u1' } as any,
  logs: [{ id: 'log-1', action: 'login' }]
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockImplementation((table) => {
      if (table === 'users') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: { is_admin: mocks.isAdmin }, error: null })) }) }) };
      }
      if (table === 'system_logs') {
        const chain = {
          select: vi.fn().mockReturnThis(),
          in: vi.fn().mockReturnThis(),
          gte: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          limit: vi.fn().mockResolvedValue({ data: mocks.logs, error: null })
        };
        // For getSystemHealth which doesn't call limit but awaits directly
        (chain as any).then = (resolve: any) => resolve({ data: mocks.logs, error: null, count: 1 });
        return chain;
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Logs Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
  });

  describe('getSystemLogs', () => {
    it('should return logs', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await getSystemLogs();
      expect(result.length).toBe(1);
    });
  });

  describe('getSystemHealth', () => {
    it('should return health status', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await getSystemHealth();
      expect(result.database).toBeDefined();
    });
  });
});
