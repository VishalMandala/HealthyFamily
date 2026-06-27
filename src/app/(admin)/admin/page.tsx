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

          {/* Top KPIs Row 2 */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-primary">AI Analyses Completed</CardTitle>
                <Bot className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">{stats.totalAIAnalyses}</div>
                <p className="text-xs text-primary/80 mt-1">
                  Prescriptions decoded via Gemini
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Medications Tracked</CardTitle>
                <Pill className="h-4 w-4 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalMedications}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Active & past prescriptions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Family Size</CardTitle>
                <Activity className="h-4 w-4 text-sky-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.totalFamilies > 0 ? (stats.totalUsers / stats.totalFamilies).toFixed(1) : 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Members per family
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-2 shadow-sm border-border">
              <CardHeader>
                <CardTitle>User Growth (Last 30 Days)</CardTitle>
                <CardDescription>Daily new user registrations across the platform.</CardDescription>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={stats.userGrowth}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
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
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))'
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="newUsers" 
                        name="New Users"
                        stroke="#2563EB" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorUsers)" 
                        activeDot={{ r: 6, strokeWidth: 0, fill: '#2563EB' }}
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
