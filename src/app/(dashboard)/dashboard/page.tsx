'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, Variants } from 'framer-motion';
import {
  CalendarDays, Pill, FileText, Upload, Plus,
  Clock, AlertTriangle, CheckCircle2, TrendingUp,
  ChevronRight, Heart, Activity, Users, Baby,
  ArrowUpRight, Stethoscope, ClipboardList, Award,
  Siren
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  useProfileStore, useMedicationStore, useAppointmentStore,
  useActivityStore, useNotificationStore, useFamilyStore, useHealthIntelligenceStore,
  useDoctorStore, useVisitStore
} from '@/lib/store';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow, isToday, isTomorrow, isThisWeek } from 'date-fns';
import { formatProfileName } from '@/lib/utils';
import { useTranslation } from '@/lib/store/language-store';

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

// ── Stat Card ───────────────────────────────────────────────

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
          <Card className="border bg-card hover:border-border transition-colors duration-200 group cursor-pointer">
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

// ── Member Health Card ──────────────────────────────────────

function MemberHealthCard({
  name, conditions, adherence, healthScore, nextAppointment, alerts, avatarColor, caregiverMode,
}: {
  name: string;
  conditions: string[];
  adherence: number;
  healthScore: number;
  nextAppointment?: string;
  alerts: string[];
  avatarColor: string;
  caregiverMode?: boolean;
}) {
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase();
  return (
    <motion.div variants={itemVariants} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
      <Card className="border bg-card hover:border-border transition-colors h-full">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className="relative">
              <Avatar className="w-14 h-14 flex-shrink-0 shadow-md ring-2 ring-background">
                <AvatarFallback
                  className="text-base font-bold text-white bg-gradient-to-br"
                  style={{ backgroundImage: `linear-gradient(to bottom right, ${avatarColor}, ${avatarColor}dd)` }}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-1 -right-1">
                <Badge variant="outline" className={cn(
                  "px-1.5 py-0.5 text-[10px] shadow-sm font-bold",
                  healthScore >= 80 ? "border-green-200 text-green-700 bg-green-100" : 
                  healthScore >= 60 ? "border-amber-200 text-amber-700 bg-amber-100" : 
                  "border-red-200 text-red-700 bg-red-100"
                )}>
                  {healthScore}
                </Badge>
              </div>
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <h3 className="text-base font-bold text-foreground">{name}</h3>
              </div>
              
              <div className="flex flex-wrap gap-1.5 mt-2">
                {conditions.map((c) => (
                  <Badge key={c} variant="secondary" className="text-[10px] px-2 py-0.5 font-medium bg-secondary/50">
                    {c}
                  </Badge>
                ))}
                {conditions.length === 0 && (
                  <span className="text-xs text-muted-foreground font-medium">No active conditions</span>
                )}
              </div>

              {/* Adherence */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">Medicine Adherence</span>
                  <span className={cn(
                    'font-bold',
                    adherence >= 90 ? 'text-green-600' :
                    adherence >= 70 ? 'text-amber-500' : 'text-red-500'
                  )}>
                    {adherence}%
                  </span>
                </div>
                <Progress
                  value={adherence}
                  className="h-2 shadow-inner bg-muted/50"
                  indicatorClassName={cn(
                    adherence >= 90 ? 'bg-green-500' :
                    adherence >= 70 ? 'bg-amber-500' : 'bg-red-500'
                  )}
                />
              </div>

              {/* Next appointment */}
              {nextAppointment && (
                <div className="flex items-center gap-2 mt-4 text-xs font-medium text-muted-foreground bg-muted/30 p-2 rounded-md">
                  <CalendarDays className="w-3.5 h-3.5 text-primary" />
                  <span className="truncate">Next: {nextAppointment}</span>
                </div>
              )}

              {/* Alerts */}
              {alerts.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {alerts.map((alert, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs font-medium text-red-600 bg-red-500/10 p-1.5 rounded-md">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{alert}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Caregiver Mode Details */}
              {caregiverMode && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4 pt-4 border-t border-border/50 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Recent Vitals</span>
                    <span className="font-semibold text-primary">Normal</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-muted/50 p-2 rounded">
                      <p className="text-muted-foreground mb-0.5">Blood Pressure</p>
                      <p className="font-semibold">120/80 mmHg</p>
                    </div>
                    <div className="bg-muted/50 p-2 rounded">
                      <p className="text-muted-foreground mb-0.5">Heart Rate</p>
                      <p className="font-semibold">72 bpm</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Appointment Card ────────────────────────────────────────

function AppointmentCard({
  title, doctorName, profileName, dateTime, type, location,
}: {
  title: string;
  doctorName?: string;
  profileName: string;
  dateTime: string;
  type: string;
  location?: string;
}) {
  const date = new Date(dateTime);
  const typeColors: Record<string, string> = {
    'doctor-visit': '#2563EB',
    'lab-test': '#14B8A6',
    'vaccination': '#22C55E',
    'pregnancy-checkup': '#EC4899',
    'follow-up': '#F59E0B',
  };
  const color = typeColors[type] || '#64748B';
  const dateLabel = isToday(date) ? 'Today' : isTomorrow(date) ? 'Tomorrow' : format(date, 'MMM d');

  return (
    <motion.div 
      whileHover={{ scale: 1.01, backgroundColor: 'rgba(0,0,0,0.02)' }}
      className="flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer group"
    >
      <div
        className="w-1.5 h-full min-h-[52px] rounded-full flex-shrink-0 group-hover:scale-y-110 transition-transform"
        style={{ backgroundColor: color }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground line-clamp-1">{title}</p>
        <p className="text-xs font-medium text-muted-foreground mt-1">
          {profileName}{doctorName ? ` · ${doctorName}` : ''}
        </p>
        {location && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1 flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-muted-foreground/50"/> {location}
          </p>
        )}
      </div>
      <div className="text-right flex-shrink-0 flex flex-col items-end">
        <Badge
          variant="secondary"
          className="text-[10px] font-bold px-2 py-0.5"
          style={{ backgroundColor: `${color}15`, color }}
        >
          {dateLabel}
        </Badge>
        <p className="text-xs font-medium text-muted-foreground mt-1.5">{format(date, 'h:mm a')}</p>
      </div>
    </motion.div>
  );
}

// ── Activity Item ───────────────────────────────────────────

function ActivityEntry({
  title, description, profileName, type, timestamp,
}: {
  title: string;
  description?: string;
  profileName?: string;
  type: string;
  timestamp: string;
}) {
  const typeIcons: Record<string, { icon: React.ElementType; color: string }> = {
    'report-uploaded': { icon: Upload, color: '#14B8A6' },
    'medicine-missed': { icon: AlertTriangle, color: '#EF4444' },
    'pregnancy-milestone': { icon: Baby, color: '#EC4899' },
    'appointment-booked': { icon: CalendarDays, color: '#2563EB' },
    'medicine-taken': { icon: CheckCircle2, color: '#22C55E' },
    'profile-updated': { icon: Users, color: '#8B5CF6' },
  };
  const { icon: Icon, color } = typeIcons[type] || { icon: Activity, color: '#64748B' };

  return (
    <motion.div whileHover={{ x: 4 }} className="flex items-start gap-4 py-3 group cursor-default">
      <div
        className="p-2 rounded-xl flex-shrink-0 mt-0.5 shadow-sm group-hover:scale-110 transition-transform"
        style={{ backgroundColor: `${color}15`, border: `1px solid ${color}30` }}
      >
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{description}</p>
        )}
        {profileName && (
          <p className="text-xs font-medium text-primary/80 mt-1">{profileName}</p>
        )}
      </div>
      <span className="text-[11px] font-medium text-muted-foreground flex-shrink-0 whitespace-nowrap">
        {formatDistanceToNow(new Date(timestamp), { addSuffix: true })}
      </span>
    </motion.div>
  );
}

// ── Quick Action ────────────────────────────────────────────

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

// ── Main Dashboard ──────────────────────────────────────────

export default function DashboardPage() {
  const { profiles } = useProfileStore();
  const { medications, getAdherenceForProfile } = useMedicationStore();
  const { getUpcomingAppointments } = useAppointmentStore();
  const { activities } = useActivityStore();
  const { notifications } = useNotificationStore();
  const { family } = useFamilyStore();
  const { getFamilyHealthScore } = useHealthIntelligenceStore();
  const { doctors } = useDoctorStore();
  const { getRecentVisits, getUpcomingFollowUps, visits } = useVisitStore();
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [caregiverMode, setCaregiverMode] = useState(false);
  const [isSosTriggering, setIsSosTriggering] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) {
    return (
      <motion.div 
        variants={containerVariants} 
        initial="hidden" 
        animate="show" 
        className="space-y-6"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <motion.div key={i} variants={itemVariants}>
              <Card className="border bg-card">
                <CardContent className="p-5">
                  <div className="flex justify-between items-start animate-pulse">
                    <div className="space-y-3 w-full">
                      <div className="h-3 bg-muted rounded w-20" />
                      <div className="h-8 bg-muted rounded w-12" />
                      <div className="h-3 bg-muted rounded w-28" />
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-muted flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.div>
    );
  }

  const upcomingApts = getUpcomingAppointments();
  const activeAlerts = notifications.filter(n => !n.read && (n.type === 'health-alert' || n.type === 'missed-medicine'));
  const totalMeds = medications.filter(m => m.active).length;
  const avatarColors = ['#2563EB', '#14B8A6', '#EC4899', '#F59E0B'];
  const recentVisits = getRecentVisits(3);
  const upcomingFollowUps = getUpcomingFollowUps().slice(0, 3);
  const specColors: Record<string, string> = {
    general: '#2563EB', pediatrics: '#EC4899', cardiology: '#EF4444',
    dermatology: '#F59E0B', orthopedics: '#14B8A6', gynecology: '#A855F7',
    neurology: '#6366F1', other: '#64748B',
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Welcome banner */}
      <motion.div variants={itemVariants} className="relative overflow-hidden rounded-2xl border bg-primary/5 p-8 lg:p-10">
        <Image
          src="/images/banner_main_dashboard.png"
          alt="Welcome Family"
          fill
          className="object-cover object-right opacity-40"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent" />
        
        <div className="relative z-10 max-w-lg">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border-primary/20 backdrop-blur-md">
              ✨ Family Dashboard
            </Badge>
            <h2 className="text-2xl lg:text-4xl font-bold text-foreground tracking-tight">
              {t('dashboard.greeting') !== 'dashboard.greeting' ? t('dashboard.greeting') : `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}`} 👋
            </h2>
            <p className="text-sm lg:text-lg text-muted-foreground mt-3 font-medium leading-relaxed">
              {t('dashboard.subtitle') !== 'dashboard.subtitle' ? t('dashboard.subtitle') : `Here's how `}<span className="text-foreground font-semibold">{family?.name || 'your family'}</span>{t('dashboard.subtitle') !== 'dashboard.subtitle' ? '' : ` is doing today. Everything is up to date.`}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 bg-card/60 backdrop-blur-sm p-3 rounded-2xl w-fit border border-primary/10 shadow-sm">
                <Switch
                  checked={caregiverMode}
                  onCheckedChange={setCaregiverMode}
                  id="caregiver-mode"
                  className="data-[state=checked]:bg-primary"
                />
                <label htmlFor="caregiver-mode" className="text-sm font-semibold cursor-pointer select-none">
                  Caregiver Mode
                </label>
                <Badge variant="outline" className="text-[10px] ml-2 border-primary/20 text-primary bg-primary/5">
                  {caregiverMode ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={isSosTriggering}
                onClick={async () => {
                  setIsSosTriggering(true);
                  try {
                    const res = await fetch('/api/emergency/sos', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        profileId: profiles[0]?.id || 'unknown',
                        profileName: profiles[0] ? `${profiles[0].firstName} ${profiles[0].lastName}` : 'Patient',
                        contacts: profiles[0]?.emergencyContacts || [],
                        location: { latitude: 37.7749, longitude: -122.4194 } // Mock GPS
                      })
                    });
                    
                    if (res.ok) {
                      toast.error("SOS Alert Dispatched", {
                        description: "Emergency contacts have been notified and location shared."
                      });
                    }
                  } catch (e) {
                    console.error(e);
                  } finally {
                    setIsSosTriggering(false);
                  }
                }}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white p-3 rounded-2xl border border-red-500 shadow-lg font-bold disabled:opacity-50"
              >
                <Siren className="w-5 h-5 animate-pulse" />
                {isSosTriggering ? 'TRIGGERING...' : 'EMERGENCY SOS'}
              </motion.button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={containerVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <StatCard
          title="Family Members"
          value={profiles.length}
          subtitle="Active profiles"
          icon={Users}
          color="#2563EB"
          href="/profiles"
        />
        <StatCard
          title="Upcoming"
          value={upcomingApts.length}
          subtitle="Appointments this week"
          icon={CalendarDays}
          color="#14B8A6"
          href="/appointments"
        />
        <StatCard
          title="Active Medicines"
          value={totalMeds}
          subtitle="Across all members"
          icon={Pill}
          color="#8B5CF6"
          href="/medications"
        />
        <StatCard
          title="Alerts"
          value={activeAlerts.length}
          subtitle={activeAlerts.length > 0 ? 'Needs attention' : 'All clear'}
          icon={AlertTriangle}
          color={activeAlerts.length > 0 ? '#EF4444' : '#22C55E'}
          href="/dashboard"
        />
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={itemVariants}>
        <Card className="border bg-card">
          <CardContent className="p-4">
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-1">
              <QuickAction label={t('dashboard.scan_rx') !== 'dashboard.scan_rx' ? 'Report' : 'Upload Report'} icon={Upload} href="/vault" color="#14B8A6" delay={0.1} />
              <QuickAction label={t('dashboard.log_reading') !== 'dashboard.log_reading' ? t('dashboard.log_reading') : 'Add Medicine'} icon={Pill} href="/medications" color="#8B5CF6" delay={0.2} />
              <QuickAction label={t('dashboard.book_visit') !== 'dashboard.book_visit' ? t('dashboard.book_visit') : 'Book Appt'} icon={CalendarDays} href="/appointments" color="#2563EB" delay={0.3} />
              <QuickAction label={t('dashboard.scan_rx') !== 'dashboard.scan_rx' ? t('dashboard.scan_rx') : 'Scan Rx'} icon={FileText} href="/prescriptions" color="#F59E0B" delay={0.4} />
              <QuickAction label="My Doctors" icon={Stethoscope} href="/doctors" color="#EC4899" delay={0.5} />
              <QuickAction label="Pharmacy" icon={Pill} href="/dashboard/pharmacy" color="#14B8A6" delay={0.55} />
              <QuickAction label="Log Visit" icon={ClipboardList} href="/visits" color="#22C55E" delay={0.6} />
              <QuickAction label={t('dashboard.journey') !== 'dashboard.journey' ? t('dashboard.journey') : 'Journey'} icon={Award} href="/dashboard/achievements" color="#F59E0B" delay={0.7} />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Family Members — Health Snapshot */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Heart className="w-5 h-5 text-primary" />
              Health Snapshot
            </h3>
            <Link href="/profiles" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1 bg-primary/10 px-3 py-1.5 rounded-full transition-colors hover:bg-primary/20">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            {profiles.map((profile, idx) => {
              const adherence = getAdherenceForProfile(profile.id);
              const nextApt = upcomingApts.find(a => a.profileId === profile.id);
              const alerts: string[] = [];
              if (adherence < 80) alerts.push('Low medicine adherence');
              if (profile.id === 'profile-1') alerts.push('HbA1c above target');

              return (
                <MemberHealthCard
                  key={profile.id}
                  name={formatProfileName(profile)}
                  conditions={profile.conditions.filter(c => c.status === 'active').map(c => c.name)}
                  adherence={adherence}
                  healthScore={getFamilyHealthScore(profile.id)}
                  nextAppointment={nextApt ? format(new Date(nextApt.dateTime), 'MMM d · h:mm a') : undefined}
                  alerts={alerts}
                  avatarColor={avatarColors[idx % avatarColors.length]}
                  caregiverMode={caregiverMode}
                />
              );
            })}
          </div>
        </motion.div>

        {/* Right column */}
        <motion.div variants={itemVariants} className="space-y-8">
          {/* Upcoming Appointments */}
          <Card className="border bg-card flex flex-col h-full max-h-[400px]">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-primary" />
                  Upcoming
                </CardTitle>
                <Link href="/appointments" className="text-xs font-semibold text-primary hover:underline hover:text-primary/80 transition-colors">
                  See all
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-3 overflow-y-auto custom-scrollbar">
              {upcomingApts.length > 0 ? (
                <div className="space-y-1">
                  {upcomingApts.slice(0, 4).map((apt) => {
                    const profile = profiles.find(p => p.id === apt.profileId);
                    return (
                      <AppointmentCard
                        key={apt.id}
                        title={apt.title}
                        doctorName={apt.doctorName}
                        profileName={profile ? formatProfileName(profile) : ''}
                        dateTime={apt.dateTime}
                        type={apt.type}
                        location={apt.hospital}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <CalendarDays className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    No upcoming appointments
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border bg-card flex flex-col max-h-[400px] mt-6">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 overflow-y-auto custom-scrollbar">
              <div className="divide-y divide-border/30">
                {activities.slice(0, 5).map((act) => (
                  <ActivityEntry
                    key={act.id}
                    title={act.title}
                    description={act.description}
                    profileName={act.profileName}
                    type={act.type}
                    timestamp={act.createdAt}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* My Doctors — Quick Access */}
      {doctors.length > 0 && (
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-primary" />
              My Doctors
            </h3>
            <Link href="/doctors" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 bg-primary/10 px-3 py-1.5 rounded-full">
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
            {doctors.slice(0, 6).map((doc) => {
              const color = specColors[doc.specialization] || '#64748B';
              const initials = doc.name.replace(/^Dr\.?\s*/i, '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
              return (
                <Link key={doc.id} href="/doctors" className="flex flex-col items-center gap-2 group flex-shrink-0">
                  <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                    <Avatar className="w-14 h-14 shadow-md ring-2 ring-background group-hover:ring-primary/30 transition-all">
                      <AvatarFallback className="text-sm font-bold text-white" style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)` }}>
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </motion.div>
                  <div className="text-center">
                    <p className="text-xs font-semibold text-foreground truncate max-w-[80px]">{doc.name.replace(/^Dr\.?\s*/i, '')}</p>
                    <p className="text-[10px] text-muted-foreground capitalize">{doc.specialization}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Recent Visits & Follow-ups */}
      {(recentVisits.length > 0 || upcomingFollowUps.length > 0) && (
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Recent Visits */}
          {recentVisits.length > 0 && (
            <motion.div variants={itemVariants}>
              <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-lg">
                <CardHeader className="pb-3 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-primary" />
                      Recent Visits
                    </CardTitle>
                    <Link href="/visits" className="text-xs font-semibold text-primary hover:underline">
                      See all
                    </Link>
                  </div>
                </CardHeader>
                <CardContent className="p-3">
                  <div className="space-y-2">
                    {recentVisits.map((visit) => (
                      <div key={visit.id} className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-colors">
                        <div className="flex flex-col items-center justify-center w-10 h-10 rounded-xl bg-primary/10 flex-shrink-0">
                          <span className="text-sm font-bold text-primary leading-none">{new Date(visit.visitDate).getDate()}</span>
                          <span className="text-[8px] font-semibold text-primary/70 uppercase">{format(new Date(visit.visitDate), 'MMM')}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{visit.reason || visit.diagnosis || 'Consultation'}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {visit.doctor?.name || 'Doctor'}{visit.profileName ? ` · ${visit.profileName}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Upcoming Follow-ups */}
          {upcomingFollowUps.length > 0 && (
            <motion.div variants={itemVariants}>
              <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-lg">
                <CardHeader className="pb-3 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-amber-500" />
                      Upcoming Follow-ups
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-3">
                  <div className="space-y-2">
                    {upcomingFollowUps.map((visit) => (
                      <div key={visit.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/10">
                        <div className="p-2 rounded-lg bg-amber-500/10">
                          <CalendarDays className="w-4 h-4 text-amber-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{visit.doctor?.name || 'Follow-up'}</p>
                          <p className="text-xs text-muted-foreground">{visit.profileName} · {visit.reason || 'Follow-up visit'}</p>
                        </div>
                        <Badge variant="secondary" className="text-[10px] font-bold text-amber-600 bg-amber-500/10 border-0 flex-shrink-0">
                          {format(new Date(visit.followUpDate!), 'MMM d')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  );
}
