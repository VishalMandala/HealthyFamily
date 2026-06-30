'use client';

import React, { useEffect, useState } from 'react';
import { getPlatformStats } from '@/app/actions/admin';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Stethoscope, CalendarDays, TrendingUp, Loader2, FolderHeart, Pill, Bot, Activity } from 'lucide-react';
import { toast } from 'sonner';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeChart, setActiveChart] = useState<'users' | 'revenue'>('users');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const statsData = await getPlatformStats();
      setStats(statsData);
    } catch (error) {
      toast.error('Failed to load platform stats');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Admin Analytics</h1>
        <p className="text-muted-foreground mt-1">Overview of platform usage, growth, and metrics.</p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : stats ? (
        <div className="space-y-6">
          {/* Top KPIs Row 1 */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Across {stats.totalFamilies} families
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Verified Doctors</CardTitle>
                <Stethoscope className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalVerifiedDoctors}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Active medical providers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Appointments</CardTitle>
                <CalendarDays className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalAppointments}</div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  {stats.appointmentsThisMonth} this month
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Health Vault Files</CardTitle>
                <FolderHeart className="h-4 w-4 text-indigo-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalVaultDocuments}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Documents stored securely
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Top KPIs Row 2: Telemedicine, Transactions, & Platform Health */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="relative overflow-hidden border-emerald-100 bg-emerald-50/20 dark:border-emerald-950 dark:bg-emerald-950/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">Platform Transaction Volume</CardTitle>
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black text-emerald-800 dark:text-emerald-400">
                  ₹{stats.grossRevenue?.toLocaleString('en-IN') || 0}
                </div>
                <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-1">
                  Gross payouts processed · ₹{stats.totalRefunds || 0} refunded
                </p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-rose-100 bg-rose-50/20 dark:border-rose-950 dark:bg-rose-950/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-rose-800 dark:text-rose-400">Active Telemedicine Calls</CardTitle>
                <div className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black text-rose-800 dark:text-rose-400">
                  {stats.activeTelemedicine} Active Now
                </div>
                <p className="text-xs text-rose-600 dark:text-rose-500 mt-1">
                  {stats.todayTelemedicine} total telemedicine calls scheduled today
                </p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-blue-100 bg-blue-50/20 dark:border-blue-950 dark:bg-blue-950/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-blue-800 dark:text-blue-400">System Health Dashboard</CardTitle>
                <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black text-blue-800 dark:text-blue-400">
                  {stats.systemUptime}% Uptime
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-500 mt-1">
                  Latency: {stats.avgLatency}ms · Error Rate: {stats.errorRate}%
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-2 shadow-sm border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>{activeChart === 'users' ? 'User Growth' : 'Transaction Volume'} (Last 30 Days)</CardTitle>
                  <CardDescription>
                    {activeChart === 'users' 
                      ? 'Daily new user registrations across the platform.' 
                      : 'Daily processed payment transaction volume.'
                    }
                  </CardDescription>
                </div>
                <div className="flex gap-2 bg-muted p-1 rounded-lg">
                  <button 
                    onClick={() => setActiveChart('users')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      activeChart === 'users' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    User Growth
                  </button>
                  <button 
                    onClick={() => setActiveChart('revenue')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      activeChart === 'revenue' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Transactions
                  </button>
                </div>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={activeChart === 'users' ? stats.userGrowth : stats.transactionGrowth}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorChart" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={activeChart === 'users' ? '#2563EB' : '#10B981'} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={activeChart === 'users' ? '#2563EB' : '#10B981'} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                        minTickGap={30}
                      />
                      <YAxis 
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                        tickFormatter={(value) => activeChart === 'users' ? value : `₹${value}`}
                      />
                      <Tooltip 
                        formatter={(value) => activeChart === 'users' ? [value, 'New Users'] : [`₹${value}`, 'Revenue']}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))'
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey={activeChart === 'users' ? 'newUsers' : 'amount'} 
                        stroke={activeChart === 'users' ? '#2563EB' : '#10B981'} 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorChart)" 
                        activeDot={{ r: 6, strokeWidth: 0, fill: activeChart === 'users' ? '#2563EB' : '#10B981' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border flex flex-col">
              <CardHeader>
                <CardTitle>Activity Feed</CardTitle>
                <CardDescription>Recent platform events.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto pr-2 custom-scrollbar max-h-[300px]">
                <div className="space-y-4">
                  {stats.recentLogs?.length > 0 ? (
                    stats.recentLogs.map((log: any) => {
                      // Determine colors based on level
                      let colorClass = "bg-blue-500 text-blue-500";
                      if (log.level === 'warning') colorClass = "bg-amber-500 text-amber-500";
                      if (log.level === 'error') colorClass = "bg-red-500 text-red-500";
                      if (log.level === 'critical') colorClass = "bg-red-700 text-red-700";
                      if (log.level === 'info') colorClass = "bg-emerald-500 text-emerald-500";
                      
                      const timeString = new Date(log.created_at).toLocaleString([], {
                        month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'
                      });

                      return (
                        <div key={log.id} className="flex items-start gap-3 text-sm">
                          <div className={`w-2 h-2 rounded-full ${colorClass.split(' ')[0]} mt-1.5 flex-shrink-0`} />
                          <div>
                            <p className="text-foreground font-medium">{log.message}</p>
                            <p className="text-muted-foreground text-xs flex items-center gap-2">
                              <span>{timeString}</span>
                              <span className="opacity-50">•</span>
                              <span className="uppercase text-[10px] tracking-wider">{log.service}</span>
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center text-muted-foreground py-8 text-sm">
                      No recent activity.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
