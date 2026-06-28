'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, Variants } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Users, Calendar, Clock, Activity, ArrowRight, Video, 
  CalendarDays, FileText, Settings, Stethoscope, ClipboardList, Star 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { createClient } from '@/lib/supabase/client';
import { Loader2 } from 'lucide-react';
import { getDoctorDashboardStats } from '@/app/actions/doctorDashboard';

// ── Animation Variants ──────────────────────────────────────

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

// ── Shared Components ───────────────────────────────────────

function StatCard({
  title, value, subtitle, icon: Icon, color, href,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  href: string;
}) {
  return (
    <motion.div variants={itemVariants}>
      <Link href={href}>
        <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.15 }}>
          <Card className="card-healthcare hover:border-border transition-all duration-300 group cursor-pointer h-full hover:shadow-md">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground">{subtitle}</p>
                </div>
                <div
                  className="p-2.5 rounded-xl transition-colors"
                  style={{ backgroundColor: `${color}10` }}
                >
                  <Icon className="w-5 h-5" style={{ color }} />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </Link>
    </motion.div>
  );
}

function QuickAction({
  label, icon: Icon, href, color, delay
}: {
  label: string;
  icon: React.ElementType;
  href: string;
  color: string;
  delay: number;
}) {
  return (
    <motion.div variants={itemVariants}>
      <Link
        href={href}
        className="flex flex-col items-center gap-2.5 p-3 rounded-xl hover:bg-muted transition-colors group cursor-pointer"
      >
        <div
          className="p-3 rounded-xl transition-transform duration-150 group-hover:scale-105"
          style={{ backgroundColor: `${color}10` }}
        >
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-foreground text-center leading-tight">
          {label}
        </span>
      </Link>
    </motion.div>
  );
}

export default function DoctorOverviewPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Real data state
  const [todayVisits, setTodayVisits] = useState<any[]>([]);
  const [activePatientsCount, setActivePatientsCount] = useState(0);
  const [hoursLogged, setHoursLogged] = useState(0);
  const [pendingReports, setPendingReports] = useState(0);
  const [weeklyAppointments, setWeeklyAppointments] = useState<any[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);

  useEffect(() => {
    let channel: any = null;

    async function loadDashboard() {
      const res = await getDoctorDashboardStats();
      if (!res.success || !res.doctor) {
        setLoading(false);
        return;
      }

      setProfile(res.doctor);
      setActivePatientsCount(res.patientsCount || 0);
      setTodayVisits(res.todayVisits || []);
      setHoursLogged(res.hoursLogged || 0);
      setPendingReports(res.pendingReports || 0);
      setWeeklyAppointments(res.weeklyAppointments || []);
      setAverageRating(res.averageRating || 0);
      setTotalRatings(res.totalRatings || 0);
      setLoading(false);

      // Subscribe to Realtime Updates for Appointments
      const channelName = `doctor-dashboard-${res.doctor.id}-${Date.now()}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'appointments', filter: `platform_doctor_id=eq.${res.doctor.id}` },
          async () => {
            // Re-fetch today's appointments
            const refreshRes = await getDoctorDashboardStats();
            if (refreshRes.success) {
              setTodayVisits(refreshRes.todayVisits || []);
            }
          }
        )
        .subscribe();
    }
    
    loadDashboard();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
      </div>
    );
  }

  const consultationsTodayCount = todayVisits.length;

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Welcome banner */}
      <motion.div variants={itemVariants} className="relative overflow-hidden rounded-3xl border border-border/50 bg-gradient-to-br from-[#2563EB]/10 via-background to-background p-8 lg:p-10 shadow-sm backdrop-blur-xl">
        <div className="absolute inset-0 bg-gradient-to-r from-background/50 via-background/20 to-transparent z-10 pointer-events-none" />
        
        <div className="relative z-20 max-w-lg">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <Badge variant="secondary" className="mb-4 bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/20 backdrop-blur-md">
              ✨ Provider Dashboard
            </Badge>
            <h2 className="text-2xl lg:text-4xl font-bold text-foreground tracking-tight">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'} 👋
            </h2>
            <p className="text-sm lg:text-lg text-muted-foreground mt-3 font-medium leading-relaxed">
              Welcome back, <span className="text-foreground font-semibold">{profile?.name || 'Doctor'}</span>. Here is what's happening with your practice today.
            </p>
          </motion.div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={containerVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <StatCard
          title="Today's Visits"
          value={consultationsTodayCount}
          subtitle="Scheduled for today"
          icon={CalendarDays}
          color="#2563EB"
          href="/doctor-dashboard/appointments"
        />
        <StatCard
          title="Active Patients"
          value={activePatientsCount}
          subtitle="Total linked profiles"
          icon={Users}
          color="#14B8A6"
          href="/doctor-dashboard/patients"
        />
        <StatCard
          title="Pending Reports"
          value={pendingReports}
          subtitle="Requires your review"
          icon={Activity}
          color="#F59E0B"
          href="/doctor-dashboard/visits"
        />
        <StatCard
          title="Hours Logged"
          value={`${hoursLogged}h`}
          subtitle="This week"
          icon={Clock}
          color="#8B5CF6"
          href="/doctor-dashboard/settings"
        />
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={itemVariants}>
        <Card className="card-healthcare">
          <CardContent className="p-4">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
              <QuickAction label="Patient Directory" icon={Users} href="/doctor-dashboard/patients" color="#14B8A6" delay={0.1} />
              <QuickAction label="View Schedule" icon={CalendarDays} href="/doctor-dashboard/appointments" color="#2563EB" delay={0.2} />
              <QuickAction label="Review Labs" icon={FileText} href="/doctor-dashboard/visits" color="#F59E0B" delay={0.3} />
              <QuickAction label="Update Hours" icon={Clock} href="/doctor-dashboard/settings" color="#8B5CF6" delay={0.4} />
              <QuickAction label="Log Visit" icon={ClipboardList} href="/doctor-dashboard/appointments" color="#22C55E" delay={0.5} />
              <QuickAction label="Settings" icon={Settings} href="/doctor-dashboard/settings" color="#64748B" delay={0.6} />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Today's Schedule */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#2563EB]" />
              Today's Schedule
            </h3>
            <Link href="/doctor-dashboard/appointments" className="text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1 bg-[#2563EB]/10 px-3 py-1.5 rounded-full transition-colors hover:bg-[#2563EB]/20">
              View Calendar <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <Card className="card-healthcare overflow-hidden">
            <CardContent className="p-0">
              {todayVisits.length > 0 ? (
                <div className="divide-y divide-border">
                  {todayVisits.map((visit) => (
                    <motion.div 
                      key={visit.id} 
                      whileHover={{ backgroundColor: 'rgba(0,0,0,0.02)' }}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-5 transition-colors group"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="w-12 h-12 shadow-sm ring-1 ring-border">
                          <AvatarFallback className="bg-[#2563EB]/10 text-[#2563EB] font-bold">
                            {visit.patient_profiles?.name?.substring(0, 2).toUpperCase() || 'PA'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-bold text-foreground flex items-center gap-2">
                            {visit.patient_profiles?.name || 'Unknown Patient'}
                            {visit.status === 'urgent' && <Badge variant="destructive" className="h-5 text-[10px] px-1.5 py-0.5">Urgent</Badge>}
                          </h4>
                          <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mt-0.5">
                            <span className="capitalize">{visit.type} Consultation</span>
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 mt-4 sm:mt-0">
                        <div className="text-right hidden sm:block">
                          <p className="text-sm font-bold text-foreground">
                            {new Date(visit.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="w-full sm:w-auto font-medium"
                          style={{
                            backgroundColor: visit.type === 'online' ? '#2563EB' : undefined,
                            color: visit.type === 'online' ? 'white' : undefined,
                          }}
                          variant={visit.type === 'online' ? 'default' : 'secondary'}
                        >
                          {visit.type === 'online' ? <Video className="w-4 h-4 mr-2" /> : null}
                          {visit.type === 'online' ? 'Join Call' : 'Review Chart'}
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                    <Calendar className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h4 className="text-lg font-bold text-foreground">No appointments today</h4>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">Enjoy your day or catch up on pending reports and administrative tasks.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Analytics Sidebar */}
        <motion.div variants={itemVariants} className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#14B8A6]" />
              Practice Analytics
            </h3>
          </div>
          
          <Card className="card-healthcare h-auto pb-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Weekly Volume</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyAppointments} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} allowDecimals={false} />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="appointments" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Pending Tasks */}
          <Card className="card-healthcare flex flex-col">
            <CardHeader className="pb-3 border-b border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#F59E0B]" />
                  Pending Review
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-3 overflow-y-auto custom-scrollbar">
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <FileText className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  No pending lab results to review
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
