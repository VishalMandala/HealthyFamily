'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Flame, Heart, Moon, Watch, ChevronRight, Play } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useProfileStore } from '@/lib/store';
import { useFitnessStore } from '@/lib/store/index';
import { MetricRing } from '@/components/fitness/MetricRing';
import { WeeklyBarChart } from '@/components/fitness/WeeklyBarChart';
import { SleepStageBar } from '@/components/fitness/SleepStageBar';
import Link from 'next/link';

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
  
  // If no profiles exist, provide demo ones so the UI can be tested
  const displayProfiles = profiles.length > 0 ? profiles : [
    { id: 'p1', name: 'Demo Profile 1' },
    { id: 'p2', name: 'Demo Profile 2' }
  ];

  const [activeProfileId, setActiveProfileId] = useState<string | undefined>(undefined);
  const currentProfileId = activeProfileId || displayProfiles[0]?.id;
  
  const { getDailyMetrics, getWeeklyMetrics, getLatestSleep, getRecentWorkouts, getConnections, getGoals } = useFitnessStore();
  
  const [timeRange, setTimeRange] = useState<'1W' | '1M' | '6M' | '1Y'>('1W');

  if (!currentProfileId) return null;

  const todayMetrics = getDailyMetrics(currentProfileId);
  const weeklyMetrics = getWeeklyMetrics(currentProfileId);
  const latestSleep = getLatestSleep(currentProfileId);
  const recentWorkouts = getRecentWorkouts(currentProfileId, 3);
  const connections = getConnections(currentProfileId);
  const goals = getGoals(currentProfileId);

  // Generate chart data based on selected time range
  let chartData: { label: string; value: number }[] = [];

  if (timeRange === '1W') {
    chartData = weeklyMetrics.map(m => ({
      label: new Date(m.date).toLocaleDateString('en-US', { weekday: 'short' }),
      value: m.steps
    }));
    while (chartData.length < 7) chartData.unshift({ label: '-', value: 0 });
  } else if (timeRange === '1M') {
    // Mock 4 weeks
    chartData = [
      { label: 'Week 1', value: 52000 },
      { label: 'Week 2', value: 48000 },
      { label: 'Week 3', value: 61000 },
      { label: 'Week 4', value: 58000 },
    ];
  } else if (timeRange === '6M') {
    // Mock 6 months
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    chartData = months.map(m => ({ label: m, value: Math.floor(Math.random() * 50000) + 150000 }));
  } else if (timeRange === '1Y') {
    // Mock 12 months
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    chartData = months.map(m => ({ label: m.charAt(0), value: Math.floor(Math.random() * 50000) + 150000 }));
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Profile Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {displayProfiles.map((profile) => (
          <button
            key={profile.id}
            onClick={() => setActiveProfileId(profile.id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex-shrink-0 ${
              currentProfileId === profile.id
                ? 'bg-foreground text-background shadow-md'
                : 'bg-card border text-muted-foreground hover:bg-muted'
            }`}
          >
            {profile.name}
          </button>
        ))}
      </div>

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
              value={todayMetrics?.caloriesBurned || 0} 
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
              value={todayMetrics?.activeMinutes || 0} 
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
              value={todayMetrics?.restingHeartRate || 0} 
              max={100} // Inverse scale usually, but for UI representation
              color="#EF4444" 
              icon={<Heart className="w-5 h-5" />}
              label="Resting HR"
            />
            {todayMetrics?.restingHeartRate && (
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
                      {Math.floor(latestSleep.durationMinutes / 60)}h {latestSleep.durationMinutes % 60}m
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  <SleepStageBar 
                    deep={latestSleep.deepMinutes}
                    light={latestSleep.lightMinutes}
                    rem={latestSleep.remMinutes}
                    awake={latestSleep.awakeMinutes}
                  />
                  <div className="mt-4 flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border/50">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Sleep Score</p>
                      <p className="text-xl font-bold text-foreground">{latestSleep.sleepScore || '--'}<span className="text-sm text-muted-foreground font-medium">/100</span></p>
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
                          <h4 className="text-sm font-bold text-foreground capitalize truncate">{workout.activityType}</h4>
                          <p className="text-xs text-muted-foreground truncate">
                            {new Date(workout.date).toLocaleDateString()} · {workout.source}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-bold text-foreground">{workout.durationMinutes} <span className="text-[10px] text-muted-foreground font-medium uppercase">min</span></p>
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
                        {conn.provider.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-4">
                    <p className="text-sm text-muted-foreground mb-3">No devices connected</p>
                    <Link href="/fitness/devices" className="text-xs font-semibold text-primary bg-primary/10 px-4 py-2 rounded-lg hover:bg-primary/20 transition-colors inline-block">
                      Connect Device
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
