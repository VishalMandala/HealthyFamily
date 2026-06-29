import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getPlatformSettings, updatePlatformSetting } from '@/app/actions/admin-settings';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  user: { id: 'u1' } as any,
  settings: [{ key: 'maintenance_mode', value: false }]
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn().mockImplementation((table) => {
      if (table === 'users') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: { is_admin: mocks.isAdmin }, error: null })) }) }) };
      }
      if (table === 'platform_settings') {
        const chain = {
          select: vi.fn().mockReturnThis(),
          order: vi.fn().mockResolvedValue({ data: mocks.settings, error: null }),
          upsert: vi.fn().mockResolvedValue({ error: null })
        };
        return chain;
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Admin Settings Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
  });

  describe('getPlatformSettings', () => {
    it('should return settings', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await getPlatformSettings();
      expect(result.maintenance_mode).toBeDefined();
    });
  });

  describe('updatePlatformSetting', () => {
    it('should update setting', async () => {
      mockedCreateClient.mockReturnValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: mocks.user }, error: null }) }
      } as any);

      const result = await updatePlatformSetting('maintenance_mode', true);
      expect(result.success).toBe(true);
    });
  });
});
