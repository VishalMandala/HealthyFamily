import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getPharmacistStats, submitQuizAnswer, getRandomQuizQuestions } from '@/app/actions/pharmacyGamification';
import { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({
  user: { id: 'u1' } as any,
  staff: { id: 'phm-1', pharmacy_id: 'pharm-1', points: 100, level: 2, pharmacies: { name: 'Health Pharmacy' } }
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(() => ({ get: vi.fn() }))
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: { getUser: vi.fn().mockImplementation(() => Promise.resolve({ data: { user: mocks.user }, error: null })) },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'pharmacy_staff') {
        return { 
          select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockImplementation(() => Promise.resolve({ data: mocks.staff, error: null })) }) }),
          update: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ error: null }) }) })
        };
      }
      if (table === 'pharmacist_stats') {
        const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: mocks.staff, error: null }) };
        (chain as any).then = (resolve: any) => resolve({ data: mocks.staff, error: null });
        return chain;
      }
      if (table === 'quiz_questions') {
        return { 
          select: vi.fn().mockReturnValue({ order: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue({ data: [{ id: 'q1' }], error: null }) }) })
        };
      }
      return { select: vi.fn() };
    })
  }))
}));

const mockedCreateClient = vi.mocked(require('@supabase/ssr').createServerClient as any);

describe('Pharmacy Gamification Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getPharmacistStats', () => {
    it('should return stats for the pharmacist', async () => {
      const result = await getPharmacistStats();
      expect(result).toBeDefined();
    });
  });

  describe('submitQuizAnswer', () => {
    it('should submit an answer', async () => {
      const result = await submitQuizAnswer('quiz-1', 'A');
      expect(result.pointsAwarded).toBeDefined();
    });
  });

  describe('getRandomQuizQuestions', () => {
    it('should return random quiz questions', async () => {
      const result = await getRandomQuizQuestions(1);
      expect(result.length).toBe(1);
    });
  });
});
