import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { 
  FitnessDaily, 
  SleepSession, 
  WorkoutSession, 
  DeviceConnection, 
  BodyMetric, 
  FitnessGoals 
} from '../types';

interface FitnessState {
  dailyMetrics: FitnessDaily[];
  sleepSessions: SleepSession[];
  workouts: WorkoutSession[];
  connections: DeviceConnection[];
  bodyMetrics: BodyMetric[];
  goals: Record<string, FitnessGoals>; // profileId -> goals
  
  // Actions
  getDailyMetrics: (profileId: string) => FitnessDaily | undefined;
  getWeeklyMetrics: (profileId: string) => FitnessDaily[];
  getLatestSleep: (profileId: string) => SleepSession | undefined;
  getRecentWorkouts: (profileId: string, limit?: number) => WorkoutSession[];
  getConnections: (profileId: string) => DeviceConnection[];
  getGoals: (profileId: string) => FitnessGoals;
  
  // Mutations (for demo/UI purposes until actual backend integration)
  connectDevice: (profileId: string, provider: DeviceConnection['provider']) => void;
  disconnectDevice: (profileId: string, provider: DeviceConnection['provider']) => void;
  setGoal: (profileId: string, goal: Partial<FitnessGoals>) => void;
}

// Demo data for initial load
const DEMO_DAILY: FitnessDaily[] = [
  {
    id: 'f1',
    profileId: 'p1', // Sarah
    date: new Date().toISOString().split('T')[0],
    steps: 8432,
    caloriesBurned: 2150,
    activeMinutes: 45,
    distanceMeters: 6200,
    floorsClimbed: 12,
    avgHeartRate: 72,
    restingHeartRate: 61,
    hrvAvg: 45,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'f2',
    profileId: 'p1', // Sarah
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0], // Yesterday
    steps: 10245,
    caloriesBurned: 2400,
    activeMinutes: 65,
    distanceMeters: 7800,
    floorsClimbed: 15,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'f3',
    profileId: 'p2', // Michael
    date: new Date().toISOString().split('T')[0],
    steps: 5120,
    caloriesBurned: 1800,
    activeMinutes: 20,
    distanceMeters: 3800,
    floorsClimbed: 5,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

const DEMO_SLEEP: SleepSession[] = [
  {
    id: 's1',
    profileId: 'p1', // Sarah
    date: new Date().toISOString().split('T')[0],
    durationMinutes: 450, // 7.5 hours
    deepMinutes: 90,
    lightMinutes: 240,
    remMinutes: 100,
    awakeMinutes: 20,
    sleepScore: 85,
    source: 'Apple Health',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

const DEMO_WORKOUTS: WorkoutSession[] = [
  {
    id: 'w1',
    profileId: 'p1', // Sarah
    date: new Date().toISOString().split('T')[0],
    activityType: 'running',
    durationMinutes: 45,
    calories: 420,
    avgHeartRate: 145,
    distanceMeters: 5000,
    source: 'Garmin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

const DEMO_CONNECTIONS: DeviceConnection[] = [
  {
    id: 'c1',
    profileId: 'p1', // Sarah
    provider: 'apple_health',
    status: 'active',
    lastSyncedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'c2',
    profileId: 'p1', // Sarah
    provider: 'garmin',
    status: 'active',
    lastSyncedAt: new Date(Date.now() - 3600000).toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

const DEFAULT_GOALS: FitnessGoals = {
  dailySteps: 10000,
  dailyCalories: 2500,
  dailyActiveMinutes: 60,
  sleepHours: 8,
};

export const useFitnessStore = create<FitnessState>()(
  persist(
    (set, get) => ({
      dailyMetrics: DEMO_DAILY,
      sleepSessions: DEMO_SLEEP,
      workouts: DEMO_WORKOUTS,
      connections: DEMO_CONNECTIONS,
      bodyMetrics: [],
      goals: {},

      getDailyMetrics: (profileId) => {
        const today = new Date().toISOString().split('T')[0];
        // Use 'p1' for demo if the profile doesn't have real data yet
        const searchId = get().dailyMetrics.some(m => m.profileId === profileId) ? profileId : 'p1';
        return get().dailyMetrics.find((m) => m.profileId === searchId && m.date === today);
      },

      getWeeklyMetrics: (profileId) => {
        const searchId = get().dailyMetrics.some(m => m.profileId === profileId) ? profileId : 'p1';
        return get().dailyMetrics
          .filter((m) => m.profileId === searchId)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(-7);
      },

      getLatestSleep: (profileId) => {
        const searchId = get().sleepSessions.some(m => m.profileId === profileId) ? profileId : 'p1';
        return get().sleepSessions
          .filter((s) => s.profileId === searchId)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
      },

      getRecentWorkouts: (profileId, limit = 5) => {
        const searchId = get().workouts.some(m => m.profileId === profileId) ? profileId : 'p1';
        return get().workouts
          .filter((w) => w.profileId === searchId)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, limit);
      },

      getConnections: (profileId) => {
        const searchId = get().connections.some(m => m.profileId === profileId) ? profileId : 'p1';
        return get().connections.filter((c) => c.profileId === searchId);
      },

      getGoals: (profileId) => {
        return get().goals[profileId] || DEFAULT_GOALS;
      },

      connectDevice: (profileId, provider) => {
        set((state) => {
          const existing = state.connections.find((c) => c.profileId === profileId && c.provider === provider);
          if (existing) {
            return {
              connections: state.connections.map((c) => 
                c.id === existing.id ? { ...c, status: 'active', lastSyncedAt: new Date().toISOString() } : c
              )
            };
          }
          
          const newConnection: DeviceConnection = {
            id: `c_${Date.now()}`,
            profileId,
            provider,
            status: 'active',
            lastSyncedAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          
          return { connections: [...state.connections, newConnection] };
        });
      },

      disconnectDevice: (profileId, provider) => {
        set((state) => ({
          connections: state.connections.map((c) => 
            c.profileId === profileId && c.provider === provider
              ? { ...c, status: 'disconnected' }
              : c
          )
        }));
      },

      setGoal: (profileId, newGoal) => {
        set((state) => {
          const currentGoals = state.goals[profileId] || DEFAULT_GOALS;
          return {
            goals: {
              ...state.goals,
              [profileId]: { ...currentGoals, ...newGoal }
            }
          };
        });
      },
    }),
    {
      name: 'fitness-storage',
    }
  )
);
