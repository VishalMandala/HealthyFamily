'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Flame, Heart, Moon, Watch, Play, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useProfileStore } from '@/lib/store';
import { MetricRing } from '@/components/fitness/MetricRing';
import { WeeklyBarChart } from '@/components/fitness/WeeklyBarChart';
import { SleepStageBar } from '@/components/fitness/SleepStageBar';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { formatProfileName } from '@/lib/utils';

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
};

export default function FitnessDashboard() {
  const { profiles } = useProfileStore();
  const [activeProfileId, setActiveProfileId] = useState<string | undefined>(undefined);
  const currentProfileId = activeProfileId || profiles[0]?.id;
  
  const [timeRange, setTimeRange] = useState<'1W' | '1M' | '6M' | '1Y'>('1W');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  // State for data
  const [todayMetrics, setTodayMetrics] = useState<any>(null);
  const [weeklyMetrics, setWeeklyMetrics] = useState<any[]>([]);
  const [latestSleep, setLatestSleep] = useState<any>(null);
  const [recentWorkouts, setRecentWorkouts] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);

  const supabase = createClient();
  const goals = { dailySteps: 10000, dailyCalories: 500, dailyActiveMinutes: 30 };

  useEffect(() => {
    if (currentProfileId) {
      fetchData();
    }
  }, [currentProfileId]);

  const fetchData = async () => {
    if (!currentProfileId) return;
    setLoading(true);

    const todayStr = new Date().toISOString().split('T')[0];
    const lastWeekDate = new Date();
    lastWeekDate.setDate(lastWeekDate.getDate() - 7);
    const lastWeekStr = lastWeekDate.toISOString().split('T')[0];

    // Fetch Daily
    const { data: dailyData } = await supabase.from('fitness_daily')
      .select('*').eq('profile_id', currentProfileId).eq('date', todayStr).single();
    setTodayMetrics(dailyData || { steps: 0, calories_burned: 0, active_minutes: 0, resting_heart_rate: 0 });

    // Fetch Weekly
    const { data: weeklyData } = await supabase.from('fitness_daily')
      .select('*').eq('profile_id', currentProfileId).gte('date', lastWeekStr).order('date', { ascending: true });
    setWeeklyMetrics(weeklyData || []);

    // Fetch Sleep
    const { data: sleepData } = await supabase.from('sleep_sessions')
      .select('*').eq('profile_id', currentProfileId).order('date', { ascending: false }).limit(1).single();
    setLatestSleep(sleepData);

    // Fetch Workouts
    const { data: workoutsData } = await supabase.from('workout_sessions')
      .select('*').eq('profile_id', currentProfileId).order('date', { ascending: false }).limit(3);
    setRecentWorkouts(workoutsData || []);

    // Fetch Connections
    const { data: connData } = await supabase.from('device_connections')
      .select('*').eq('profile_id', currentProfileId);
    setConnections(connData || []);

    setLoading(false);
  };

  const handleConnectOAuth = async () => {
    if (!currentProfileId) return;
    setIsConnecting(true);
    toast.info("Connecting to Apple Health...");
    // Simulate OAuth delay
    await new Promise(r => setTimeout(r, 1500));
    
    try {
      const res = await fetch('/api/wearables/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: currentProfileId, provider: 'apple_health' })
      });
      if (!res.ok) throw new Error('Failed to connect');
      toast.success("Successfully connected Apple Health!");
      await fetchData(); // Refresh connections
    } catch (e) {
      toast.error("Error connecting device");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSyncAPI = async () => {
    if (!currentProfileId) return;
    setSyncing(true);
    toast.info("Syncing 30 days of wearable data...");
    try {
      const res = await fetch('/api/wearables/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: currentProfileId, provider: 'apple_health' })
      });
      if (!res.ok) throw new Error('Sync failed');
      toast.success("Health data synced successfully!");
      await fetchData(); // Refresh all charts
    } catch (e: any) {
      toast.error(e.message || "Failed to sync");
    } finally {
      setSyncing(false);
    }
  };

  if (!currentProfileId) return <div className="text-muted-foreground p-8">Loading profiles...</div>;

  const hasAppleHealth = connections.some(c => c.provider === 'apple_health' && c.status === 'active');

  let chartData: { label: string; value: number }[] = [];
  if (timeRange === '1W') {
    // Fill 7 days
    const last7Days = Array.from({length: 7}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });
    
    chartData = last7Days.map(dateStr => {
      const match = weeklyMetrics.find(m => m.date === dateStr);
      return {
        label: new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' }),
        value: match ? match.steps : 0
      };
    });
  } else {
    // Mock for other ranges
    chartData = [{label: 'Jan', value: 150000}, {label: 'Feb', value: 160000}];
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-10"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        {/* Profile Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar w-full sm:w-auto">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              onClick={() => setActiveProfileId(profile.id)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex-shrink-0 ${
                currentProfileId === profile.id
                  ? 'bg-foreground text-background shadow-md'
                  : 'bg-card border text-muted-foreground hover:bg-muted'
              }`}
            >
              {formatProfileName(profile)}
            </button>
          ))}
        </div>

        {hasAppleHealth ? (
          <Button onClick={handleSyncAPI} disabled={syncing || loading} variant="outline" className="gap-2 border-[#10B981]/30 hover:bg-[#10B981]/10 text-[#10B981]">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Data...' : 'Sync Wearable Data'}
          </Button>
        ) : (
          <Button onClick={handleConnectOAuth} disabled={isConnecting || loading} variant="default" className="gap-2 bg-foreground text-background hover:bg-foreground/90">
            <Watch className={`w-4 h-4 ${isConnecting ? 'animate-spin' : ''}`} />
            {isConnecting ? 'Authenticating...' : 'Connect Apple Health'}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="animate-pulse space-y-8"><div className="h-32 bg-muted rounded-xl" /><div className="h-64 bg-muted rounded-xl" /></div>
      ) : (
        <>
          {/* Main Rings Section */}
          <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border bg-card">
              <CardContent className="p-6 flex flex-col items-center justify-center">
                <MetricRing 
                  value={todayMetrics?.steps || 0} 
                  max={goals.dailySteps} 
                  color="#10B981" 
                  icon={<Activity className="w-5 h-5" />}
                  label="Steps"
                />
              </CardContent>
            </Card>
            
            <Card className="border bg-card">
              <CardContent className="p-6 flex flex-col items-center justify-center">
                <MetricRing 
                  value={todayMetrics?.calories_burned || 0} 
                  max={goals.dailyCalories} 
                  color="#F59E0B" 
                  icon={<Flame className="w-5 h-5" />}
                  label="Calories"
                />
              </CardContent>
            </Card>

            <Card className="border bg-card">
              <CardContent className="p-6 flex flex-col items-center justify-center">
                <MetricRing 
                  value={todayMetrics?.active_minutes || 0} 
                  max={goals.dailyActiveMinutes} 
                  color="#3B82F6" 
                  icon={<Play className="w-5 h-5" />}
                  label="Active Min"
                />
              </CardContent>
            </Card>

            <Card className="border bg-card">
              <CardContent className="p-6 flex flex-col items-center justify-center">
                <MetricRing 
                  value={todayMetrics?.resting_heart_rate || 0} 
                  max={100} 
                  color="#EF4444" 
                  icon={<Heart className="w-5 h-5" />}
                  label="Resting HR"
                />
                {todayMetrics?.resting_heart_rate > 0 && (
                  <span className="text-[10px] text-muted-foreground mt-1">BPM</span>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-3 gap-6">
            
            {/* Left Col: Weekly Chart & Sleep */}
            <div className="lg:col-span-2 space-y-6">
              <motion.div variants={itemVariants}>
                <Card className="border bg-card">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-500" />
                        Steps Activity
                      </CardTitle>
                      <div className="flex items-center bg-muted/50 p-0.5 rounded-lg border border-border/50">
                        {['1W', '1M', '6M', '1Y'].map((range) => (
                          <button
                            key={range}
                            onClick={() => setTimeRange(range as any)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-md transition-all ${
                              timeRange === range 
                                ? 'bg-background text-foreground shadow-sm' 
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {range}
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 pt-2">
                    <WeeklyBarChart data={chartData} color="#10B981" gridStep={5000} />
                  </CardContent>
                </Card>
              </motion.div>

              {latestSleep && (
                <motion.div variants={itemVariants}>
                  <Card className="border bg-card">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                          <Moon className="w-4 h-4 text-indigo-500" />
                          Sleep Analysis
                        </CardTitle>
                        <span className="text-xs font-semibold px-2 py-1 bg-muted rounded-md text-foreground">
                          {Math.floor(latestSleep.duration_minutes / 60)}h {latestSleep.duration_minutes % 60}m
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 pt-0">
                      <SleepStageBar 
                        deep={latestSleep.deep_minutes}
                        light={latestSleep.light_minutes}
                        rem={latestSleep.rem_minutes}
                        awake={latestSleep.awake_minutes}
                      />
                      <div className="mt-4 flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border/50">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Sleep Score</p>
                          <p className="text-xl font-bold text-foreground">{latestSleep.sleep_score || '--'}<span className="text-sm text-muted-foreground font-medium">/100</span></p>
                        </div>
                        {latestSleep.source && (
                          <div className="text-right">
                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Source</p>
                            <p className="text-sm font-medium text-foreground">{latestSleep.source}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </div>

            {/* Right Col: Workouts & Devices */}
            <div className="space-y-6">
              <motion.div variants={itemVariants}>
                <Card className="border bg-card">
                  <CardHeader className="pb-4 border-b">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Flame className="w-4 h-4 text-orange-500" />
                      Recent Workouts
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {recentWorkouts.length > 0 ? (
                      <div className="divide-y">
                        {recentWorkouts.map(workout => (
                          <div key={workout.id} className="p-4 flex items-center gap-4 hover:bg-muted/30 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                              <Activity className="w-5 h-5 text-orange-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-bold text-foreground capitalize truncate">{workout.activity_type}</h4>
                              <p className="text-xs text-muted-foreground truncate">
                                {new Date(workout.date).toLocaleDateString()} · {workout.source}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-bold text-foreground">{workout.duration_minutes} <span className="text-[10px] text-muted-foreground font-medium uppercase">min</span></p>
                              <p className="text-xs font-semibold text-orange-600">{workout.calories} <span className="text-[10px] text-orange-600/70 font-medium uppercase">kcal</span></p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-muted-foreground text-sm">
                        No recent workouts
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={itemVariants}>
                <Card className="border bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <Watch className="w-4 h-4 text-blue-500" />
                        Connected Apps
                      </CardTitle>
                      <Link href="/fitness/devices" className="text-xs font-semibold text-primary hover:underline">
                        Manage
                      </Link>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    {connections.filter(c => c.status === 'active').length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {connections.filter(c => c.status === 'active').map(conn => (
                          <div key={conn.id} className="px-3 py-1.5 bg-muted rounded-md text-xs font-medium text-foreground flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            {conn.provider.split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center p-4">
                        <p className="text-sm text-muted-foreground mb-3">No devices connected</p>
                        <Button onClick={handleConnectOAuth} disabled={isConnecting} variant="outline" className="text-xs font-semibold">
                          {isConnecting ? 'Connecting...' : 'Connect Device'}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
