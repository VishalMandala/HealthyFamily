'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Video, Plus, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';

export default function DoctorAppointmentsPage() {
  const supabase = createClient();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAppointments() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) return;

      const { data: doctorData } = await supabase
        .from('doctors')
        .select('id')
        .eq('auth_user_id', authData.user.id)
        .single();
        
      if (!doctorData) return;

      const { data: aptData } = await supabase
        .from('appointments')
        .select(`
          *,
          patient_profiles ( name )
        `)
        .eq('platform_doctor_id', doctorData.id)
        .order('date_time', { ascending: true });

      setAppointments(aptData || []);
      setLoading(false);
    }
    
    loadAppointments();
  }, [supabase]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your patient consultations and schedule.</p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" /> Schedule Visit
        </Button>
      </div>

      <Card className="card-healthcare">
        <CardHeader>
          <CardTitle>Upcoming Consultations</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : appointments.length > 0 ? (
            <div className="space-y-4">
              {appointments.map((visit) => (
                <div key={visit.id} className="flex flex-col md:flex-row md:items-center justify-between p-5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition-colors gap-4">
                  <div className="flex items-start md:items-center gap-4">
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
                      <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" /> 
                        {new Date(visit.date_time).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                        <span className="hidden sm:inline">•</span>
                        <Clock className="w-3.5 h-3.5 hidden sm:block" /> 
                        {new Date(visit.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <Button variant="outline" className="flex-1 md:flex-none">Reschedule</Button>
                    <Button className="flex-1 md:flex-none gap-2" variant={visit.type === 'online' ? 'default' : 'secondary'}>
                      {visit.type === 'online' ? <Video className="w-4 h-4" /> : null}
                      {visit.type === 'online' ? 'Join Call' : 'Check In'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No upcoming appointments.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
