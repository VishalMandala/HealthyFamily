import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAuthPharmacist, getPharmacyOrders, updateOrderStatus, getPharmacyDashboardStats } from '@/app/actions/pharmacyDashboard';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  user: { id: 'u1' } as any,
  staff: { id: 'phm-1', pharmacy_id: 'pharm-1', role: 'pharmacist', pharmacies: { name: 'Health Pharmacy' } }
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockImplementation(() => Promise.resolve({ data: { user: mocks.user }, error: null })) },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'pharmacy_staff') {
        return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: mocks.staff, error: null })) }) }) };
      }
      if (table === 'pharmacies') {
        const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { is_top_rated: true }, error: null }) };
        (chain as any).then = (resolve: any) => resolve({ data: { is_top_rated: true }, error: null });
        return chain;
      }
      if (table === 'pharmacy_orders') {
        const chain = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          in: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          update: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'order-1' }, error: null }) }) }) }) })
        };
        (chain as any).then = (resolve: any) => resolve({ data: [{ id: 'order-1', status: 'pending' }], error: null, count: 5 });
        return chain;
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(createClient as any);

describe('Pharmacy Dashboard Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { id: 'u1' };
    mocks.staff = { id: 'phm-1', pharmacy_id: 'pharm-1', role: 'pharmacist', pharmacies: { name: 'Health Pharmacy' } };
  });

  describe('getAuthPharmacist', () => {
    it('should return auth pharmacist', async () => {
      const result = await getAuthPharmacist();
      expect(result.pharmacyId).toBe('pharm-1');
    });
  });

  describe('getPharmacyOrders', () => {
    it('should return pharmacy orders', async () => {
      const result = await getPharmacyOrders();
      expect(result.orders.length).toBe(1);
    });
  });

  describe('updateOrderStatus', () => {
    it('should update order status', async () => {
      const result = await updateOrderStatus('order-1', 'shipped', 'patient-1');
      expect(result.success).toBe(true);
    });
  });

  describe('getPharmacyDashboardStats', () => {
    it('should return pharmacy dashboard stats', async () => {
      const result = await getPharmacyDashboardStats();
      expect(result.stats).toBeDefined();
    });
  });
});
