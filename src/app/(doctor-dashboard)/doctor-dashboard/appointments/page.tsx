'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Video, Plus, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { 
  getAppointments, 
  scheduleAppointment, 
  rescheduleAppointment, 
  updateAppointmentStatus 
} from '@/app/actions/doctorDashboard';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

function DoctorAppointmentsContent() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const patientIdParam = searchParams.get('patientId');

  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctorProfile, setDoctorProfile] = useState<any>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);

  const [newAppt, setNewAppt] = useState({
    profileId: '',
    title: 'General Consultation',
    date: '',
    time: '',
    type: 'online',
  });

  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');

  useEffect(() => {
    loadData();
  }, [supabase]);

  useEffect(() => {
    if (patientIdParam && patients.length > 0) {
      const match = patients.find(p => p.id === patientIdParam);
      if (match) {
        setNewAppt(prev => ({ ...prev, profileId: match.id }));
        setShowScheduleDialog(true);
      }
    }
  }, [patientIdParam, patients]);

  async function loadData() {
    setLoading(true);
    const res = await getAppointments();
    
    if (!res.success || !res.doctor) {
      setLoading(false);
      return;
    }

    setDoctorProfile(res.doctor);
    setDoctorId(res.doctor.id);
    setAppointments(res.appointments || []);
    setPatients(res.patients || []);
    
    if (res.patients && res.patients.length > 0 && !newAppt.profileId) {
      setNewAppt(prev => ({ ...prev, profileId: res.patients[0].id }));
    }

    setLoading(false);
  }

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorId) return;
    if (!newAppt.profileId) {
      toast.error('Please select a patient profile.');
      return;
    }
    setSubmitting(true);

    const res = await scheduleAppointment({
      profileId: newAppt.profileId,
      title: newAppt.title,
      date: newAppt.date,
      time: newAppt.time,
      type: newAppt.type,
    });

    if (!res.success) {
      toast.error('Failed to schedule: ' + res.error);
    } else {
      toast.success('Appointment scheduled successfully!');
      setShowScheduleDialog(false);
      setNewAppt(prev => ({ ...prev, date: '', time: '' }));
      loadData();
    }
    setSubmitting(false);
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    setSubmitting(true);

    const res = await rescheduleAppointment(selectedAppointment.id, rescheduleDate, rescheduleTime);

    if (!res.success) {
      toast.error('Failed to reschedule: ' + res.error);
    } else {
      toast.success('Appointment rescheduled successfully!');
      setShowRescheduleDialog(false);
      setSelectedAppointment(null);
      loadData();
    }
    setSubmitting(false);
  };

  const handleStatusChangeAction = async (appointmentId: string, currentStatus: string) => {
    const res = await updateAppointmentStatus(appointmentId, currentStatus);
    if (!res.success) {
      toast.error('Failed to update status: ' + res.error);
    } else {
      toast.success(`Appointment status updated to ${res.newStatus}`);
      loadData();
    }
  };

  const openRescheduleModal = (appt: any) => {
    setSelectedAppointment(appt);
    const dateObj = new Date(appt.date_time);
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    setRescheduleDate(`${yyyy}-${mm}-${dd}`);
    const hh = String(dateObj.getHours()).padStart(2, '0');
    const min = String(dateObj.getMinutes()).padStart(2, '0');
    setRescheduleTime(`${hh}:${min}`);
    setShowRescheduleDialog(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your patient consultations and schedule.</p>
        </div>
        <Button className="gap-2" onClick={() => setShowScheduleDialog(true)}>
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
                        {visit.status === 'completed' && <Badge className="h-5 text-[10px] bg-green-500 text-white hover:bg-green-600">Completed</Badge>}
                      </h4>
                      <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" /> 
                        {new Date(visit.date_time).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                        <span className="hidden sm:inline">•</span>
                        <Clock className="w-3.5 h-3.5 hidden sm:block" /> 
                        {new Date(visit.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        <span className="capitalize px-1.5 py-0.5 rounded bg-muted/65 text-[11px] font-medium border border-border">{visit.type}</span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <Button variant="outline" className="flex-1 md:flex-none" onClick={() => openRescheduleModal(visit)}>Reschedule</Button>
                    <Button 
                      className="flex-1 md:flex-none gap-2" 
                      variant={visit.status === 'completed' ? 'secondary' : (visit.type === 'online' ? 'default' : 'secondary')}
                      onClick={() => handleStatusChangeAction(visit.id, visit.status)}
                    >
                      {visit.type === 'online' && visit.status !== 'completed' ? <Video className="w-4 h-4" /> : null}
                      {visit.status === 'completed' ? 'Reopen' : (visit.type === 'online' ? 'Join Call' : 'Check In')}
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

      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Schedule a Visit</DialogTitle>
            <DialogDescription>Book a new appointment with one of your connected patients.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleScheduleVisit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Patient Profile</Label>
              {patients.length > 0 ? (
                <select
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={newAppt.profileId}
                  onChange={(e) => setNewAppt({ ...newAppt, profileId: e.target.value })}
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              ) : (
                <div className="text-sm text-red-500 py-1.5">No active patients linked.</div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">Reason for Visit</Label>
              <Input id="title" required value={newAppt.title} onChange={e => setNewAppt({...newAppt, title: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" required value={newAppt.date} onChange={e => setNewAppt({...newAppt, date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Time</Label>
                <Input id="time" type="time" required value={newAppt.time} onChange={e => setNewAppt({...newAppt, time: e.target.value})} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Consultation Type</Label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input type="radio" name="type" value="online" checked={newAppt.type === 'online'} onChange={e => setNewAppt({...newAppt, type: e.target.value})} />
                  Online Call
                </label>
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input type="radio" name="type" value="in-person" checked={newAppt.type === 'in-person'} onChange={e => setNewAppt({...newAppt, type: e.target.value})} />
                  In-Person Visit
                </label>
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setShowScheduleDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting || patients.length === 0}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Schedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showRescheduleDialog} onOpenChange={setShowRescheduleDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>Select the new date and time for this consultation.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRescheduleSubmit} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="reschedule_date">Date</Label>
                <Input id="reschedule_date" type="date" required value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reschedule_time">Time</Label>
                <Input id="reschedule_time" type="time" required value={rescheduleTime} onChange={e => setRescheduleTime(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => { setShowRescheduleDialog(false); setSelectedAppointment(null); }}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Confirm Reschedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function DoctorAppointmentsPage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
      </div>
    }>
      <DoctorAppointmentsContent />
    </Suspense>
  );
}
