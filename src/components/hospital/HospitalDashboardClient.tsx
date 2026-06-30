'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Calendar, Activity, Building, IndianRupee, TrendingUp, DollarSign, Wallet, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from 'recharts';
import { cn } from '@/lib/utils';

interface HospitalDashboardClientProps {
  stats: {
    doctorsCount: number;
    appointmentsCount: number;
    activeEpisodesCount: number;
    totalRevenue: number;
    pendingRevenue: number;
    avgAppointmentValue: number;
    revenueHistory: Array<{ month: string; revenue: number }>;
    departmentLoad: Array<{ name: string; value: number }>;
    recentActivity: Array<{ time: string; title: string; desc: string; type: string }>;
  };
  hospitalName: string;
  adminRole: string;
}

export default function HospitalDashboardClient({ stats, hospitalName, adminRole }: HospitalDashboardClientProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'doctor':
        return <Users className="w-5 h-5 text-blue-500" />;
      case 'episode':
        return <Activity className="w-5 h-5 text-purple-500" />;
      case 'appointment':
        return <Calendar className="w-5 h-5 text-amber-500" />;
      default:
        return <Building className="w-5 h-5 text-emerald-500" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border bg-slate-950 shadow-xl mb-4">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.2),rgba(255,255,255,0))]" />
        
        <div className="relative z-10 p-8 lg:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 hover:bg-blue-500/20 mb-4 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              {hospitalName || 'Institution'} B2B Portal
            </Badge>
            <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-white mb-3">
              Hospital Operations Hub
            </h2>
            <p className="text-slate-400 text-sm md:text-base font-medium max-w-xl">
              Overview dashboard for managing medical staff, patient load, care episodes, and platform financials.
            </p>
          </div>
          <div className="flex flex-col items-start md:items-end justify-center bg-white/5 border border-white/10 p-4 rounded-2xl min-w-[200px] backdrop-blur-sm">
            <span className="text-xs text-slate-400 uppercase font-semibold">Account Role</span>
            <span className="text-lg font-bold text-white capitalize mt-0.5">{adminRole} Portal</span>
            <span className="text-xs text-blue-400 font-medium mt-1">Status: Active & Verified</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-blue-100 dark:border-blue-900/30 bg-gradient-to-br from-blue-50/50 to-white dark:from-blue-950/20 dark:to-slate-900 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-blue-900 dark:text-blue-300">
              Total Doctors
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
              <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">{stats.doctorsCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Affiliated medical staff
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-purple-100 dark:border-purple-900/30 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-slate-900 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-purple-900 dark:text-purple-300">
              Active Episodes
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center">
              <Activity className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">{stats.activeEpisodesCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Patients admitted/tracked
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-amber-100 dark:border-amber-900/30 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-slate-900 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-amber-900 dark:text-amber-300">
              All Consultations
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
              <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">{stats.appointmentsCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Total appointments logged
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-emerald-100 dark:border-emerald-900/30 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">
              Platform Revenue
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
              <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              Completed payout volume
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Financial Section & Revenue Chart */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
        <CardHeader className="border-b border-border/50 pb-4">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            Institutional Revenues
          </CardTitle>
          <CardDescription>
            Gross earnings generated via consultation fees and telemedicine services.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid gap-6 lg:grid-cols-3 mb-6">
            <div className="p-4 bg-muted/30 border rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-muted-foreground block font-medium">Gross Billings</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats.totalRevenue)}</span>
              </div>
            </div>
            
            <div className="p-4 bg-muted/30 border rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-muted-foreground block font-medium">Average Order Value</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats.avgAppointmentValue)}</span>
              </div>
            </div>
            
            <div className="p-4 bg-muted/30 border rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-muted-foreground block font-medium">Pending Collections</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats.pendingRevenue)}</span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.revenueHistory} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} />
                <Tooltip 
                  formatter={(value: any) => [formatCurrency(Number(value)), 'Revenue']}
                  contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', borderRadius: '12px' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Logistics & Recent Actions */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Recent Activity */}
        <Card className="lg:col-span-4 shadow-sm border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <p className="text-sm text-muted-foreground">Latest updates from your institution.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {stats.recentActivity.map((item, i) => (
                <div key={i} className="flex items-start gap-4 group">
                  <div className="mt-0.5 w-10 h-10 rounded-xl bg-muted border border-border/50 flex items-center justify-center group-hover:scale-105 transition-transform duration-200 flex-shrink-0">
                    {getActivityIcon(item.type)}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-none text-slate-800 dark:text-slate-100">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.desc}
                    </p>
                    <p className="text-[10px] text-muted-foreground/80 font-medium">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Department Loads */}
        <Card className="lg:col-span-3 shadow-sm border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle>Department Loads</CardTitle>
            <p className="text-sm text-muted-foreground">Load distribution based on appointment volume.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.departmentLoad.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-10">No department load records.</div>
              ) : (
                stats.departmentLoad.map((dept, idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{dept.name}</span>
                      <span className="text-muted-foreground font-medium">{dept.value}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div 
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          dept.value > 60 ? "bg-amber-500" : dept.value > 80 ? "bg-red-500" : "bg-blue-600"
                        )}
                        style={{ width: `${dept.value}%` }} 
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
