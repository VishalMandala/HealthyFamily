'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Calendar, Clock, Activity, ArrowRight, Video } from 'lucide-react';
import Link from 'next/link';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { Loader2 } from 'lucide-react';

export default function DoctorOverviewPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Real data state
  const [todayVisits, setTodayVisits] = useState<any[]>([]);
  const [activePatientsCount, setActivePatientsCount] = useState(0);

  useEffect(() => {
    async function loadDashboard() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) return;

      // 1. Get Doctor Profile
      const { data: doctorData } = await supabase
        .from('doctors')
        .select('*')
        .eq('auth_user_id', authData.user.id)
        .single();
        
      if (!doctorData) return;
      setProfile(doctorData);

      // 2. Fetch Active Patients Count
      // We can query patient_profiles because RLS now allows access to linked patients!
      const { count: patientsCount } = await supabase
        .from('patient_profiles')
        .select('*', { count: 'exact', head: true });
        
      setActivePatientsCount(patientsCount || 0);

      // 3. Fetch Today's Appointments
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const { data: appointments } = await supabase
        .from('appointments')
        .select(`
          *,
          patient_profiles ( name )
        `)
        .eq('platform_doctor_id', doctorData.id)
        .gte('date_time', startOfDay.toISOString())
        .lte('date_time', endOfDay.toISOString())
        .order('date_time', { ascending: true })
        .limit(5);

      setTodayVisits(appointments || []);
      setLoading(false);
    }
    
    loadDashboard();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const greeting = `Welcome back, ${profile?.name || 'Doctor'}`;
  const consultationsTodayCount = todayVisits.length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{greeting}</h1>
          <p className="text-muted-foreground mt-1">Here is what's happening with your practice today.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/doctor-dashboard/appointments">
            <Button className="gap-2">
              <Calendar className="w-4 h-4" /> View Calendar
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="card-healthcare">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Today's Consultations</p>
                <h3 className="text-2xl font-bold text-foreground">{consultationsTodayCount}</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="card-healthcare">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Active Patients</p>
                <h3 className="text-2xl font-bold text-foreground">{activePatientsCount}</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-[#8B5CF6]/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-[#8B5CF6]" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-healthcare">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Pending Reports</p>
                <h3 className="text-2xl font-bold text-foreground">0</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center">
                <Activity className="w-6 h-6 text-[#F59E0B]" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-healthcare">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Hours Logged</p>
                <h3 className="text-2xl font-bold text-foreground">0h</h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-[#10B981]/10 flex items-center justify-center">
                <Clock className="w-6 h-6 text-[#10B981]" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        {/* Today's Appointments */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="card-healthcare shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-xl">Today's Appointments</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">You have {consultationsTodayCount} patients scheduled for today.</p>
              </div>
              <Link href="/doctor-dashboard/appointments">
                <Button variant="ghost" size="sm" className="gap-1">
                  View All <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {todayVisits.length > 0 ? (
                <div className="space-y-4 mt-4">
                  {todayVisits.map((visit) => (
                    <div key={visit.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-border bg-card/50 gap-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="w-12 h-12 border-2 border-background shadow-sm">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {visit.patient_profiles?.name?.substring(0, 2).toUpperCase() || 'PA'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-foreground flex items-center gap-2">
                            {visit.patient_profiles?.name || 'Unknown Patient'}
                            {visit.status === 'urgent' && <Badge variant="destructive" className="h-5 text-[10px]">Urgent</Badge>}
                          </h4>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {visit.type.charAt(0).toUpperCase() + visit.type.slice(1)} Consultation
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center sm:justify-end gap-3 sm:w-[200px]">
                        <div className="text-right hidden sm:block">
                          <p className="text-sm font-medium text-foreground">
                            {new Date(visit.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <Button size="sm" className="w-full sm:w-auto" variant={visit.type === 'online' ? 'default' : 'secondary'}>
                          {visit.type === 'online' ? <Video className="w-4 h-4 mr-2" /> : null}
                          Start
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground">No appointments today</h3>
                  <p className="text-muted-foreground mt-1">Enjoy your free time!</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions & Recent Activity */}
        <div className="space-y-6">
          <Card className="card-healthcare shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href="/doctor-dashboard/patients">
                <Button variant="outline" className="w-full justify-start gap-3 h-12">
                  <Users className="w-4 h-4 text-primary" /> Search Patients
                </Button>
              </Link>
              <Button variant="outline" className="w-full justify-start gap-3 h-12">
                <Activity className="w-4 h-4 text-[#F59E0B]" /> View Pending Reports
              </Button>
              <Link href="/doctor-dashboard/settings">
                <Button variant="outline" className="w-full justify-start gap-3 h-12">
                  <Clock className="w-4 h-4 text-[#8B5CF6]" /> Update Working Hours
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
