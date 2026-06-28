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
  updateAppointmentStatus,
  getDoctorAvailableSlots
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
import { DateSelector } from '@/components/ui/date-selector';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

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
    type: 'online',
  });
  
  // Calendar states
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(new Date());
  
  // Slot booking states
  const [selectedSlot, setSelectedSlot] = useState('');
  const [duration, setDuration] = useState(30);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotMessage, setSlotMessage] = useState<string | null>(null);

  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');

  useEffect(() => {
    loadData();
  }, [supabase]);

  useEffect(() => {
    async function fetchSlots() {
      if (!doctorId || !newAppt.date) {
        setAvailableSlots([]);
        setSlotMessage(null);
        return;
      }
      
      setLoadingSlots(true);
      setSlotMessage(null);
      setSelectedSlot('');
      
      const res = await getDoctorAvailableSlots(doctorId, newAppt.date, duration);
      if (res.success) {
        setAvailableSlots(res.slots || []);
        if (res.message) setSlotMessage(res.message);
        else if (res.slots?.length === 0) setSlotMessage("You have no available slots on this day.");
      } else {
        setAvailableSlots([]);
        setSlotMessage("Error loading your schedule.");
      }
      setLoadingSlots(false);
    }
    fetchSlots();
  }, [doctorId, newAppt.date, duration]);

  useEffect(() => {
    if (patientIdParam && patients.length > 0) {
      const match = patients.find(p => p.id === patientIdParam);
      if (match) {
        setNewAppt(prev => ({ ...prev, profileId: match.id, date: new Date().toISOString().split('T')[0] }));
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
    if (!selectedSlot) {
      toast.error('Please select an available time slot.');
      return;
    }
    setSubmitting(true);

    const res = await scheduleAppointment({
      profileId: newAppt.profileId,
      title: newAppt.title,
      date: newAppt.date, // The date part isn't strictly needed if we pass datetime, but keeping for compatibility if backend needs it
      time: selectedSlot.split('T')[1].substring(0, 5), // pass time string for legacy compat
      type: newAppt.type,
      dateTime: selectedSlot, // passing full ISO string if backend uses it
      durationMinutes: duration,
    });

    if (!res.success) {
      toast.error('Failed to schedule: ' + res.error);
    } else {
      toast.success('Appointment scheduled successfully!');
      
      // Trigger Push Notification to Patient
      if (res.familyId) {
        fetch('/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            familyId: res.familyId,
            title: 'New Appointment Scheduled',
            body: `Dr. ${res.doctorName} has scheduled a new appointment for ${res.patientName}.`,
            url: '/dashboard/visits'
          })
        }).catch(console.error);
      }

      setShowScheduleDialog(false);
      setNewAppt(prev => ({ ...prev, date: '' }));
      setSelectedSlot('');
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

  const syncToGoogleCalendar = async (visit: any) => {
    try {
      const duration = visit.duration_minutes || 30;
      const startTime = new Date(visit.date_time).toISOString();
      const endTime = new Date(new Date(visit.date_time).getTime() + duration * 60000).toISOString();
      
      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: visit.title || `Consultation with ${visit.patient_profiles?.name || 'Patient'}`,
          description: visit.notes || 'Scheduled via HealthyFamily',
          location: visit.hospital || visit.type,
          startTime,
          endTime
        })
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403 || res.status === 401) {
          toast.error('Google Calendar access missing. Please sign in with Google and grant Calendar permissions.');
        } else {
          toast.error(data.error || 'Failed to sync to Google Calendar');
        }
      } else {
        toast.success('Successfully synced to Google Calendar!');
      }
    } catch (e: any) {
      toast.error('Error syncing to Google Calendar: ' + e.message);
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

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getAppointmentsForDate = (date: Date) =>
    appointments.filter(a => isSameDay(new Date(a.date_time), date));

  const selectedDayApts = getAppointmentsForDate(selectedCalendarDate)
    .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime());

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your patient consultations and schedule.</p>
        </div>
        <Button className="gap-2" onClick={() => {
          setNewAppt(prev => ({ ...prev, date: new Date().toISOString().split('T')[0] }));
          setShowScheduleDialog(true);
        }}>
          <Plus className="w-4 h-4" /> Schedule Visit
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="card-healthcare">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 rounded-lg hover:bg-muted transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <CardTitle className="text-base">
                  {format(currentMonth, 'MMMM yyyy')}
                </CardTitle>
                <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 rounded-lg hover:bg-muted transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const dayApts = getAppointmentsForDate(day);
                  const isSelected = isSameDay(day, selectedCalendarDate);
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isCurrentDay = isToday(day);

                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedCalendarDate(day)}
                      className={cn(
                        'relative flex flex-col items-center py-2 rounded-lg transition-all text-sm',
                        isSelected ? 'bg-primary text-primary-foreground'
                          : isCurrentDay ? 'bg-primary/10 text-primary font-semibold'
                          : isCurrentMonth ? 'hover:bg-muted text-foreground'
                          : 'text-muted-foreground/40'
                      )}
                    >
                      <span>{format(day, 'd')}</span>
                      {dayApts.length > 0 && (
                        <div className="flex gap-0.5 mt-1">
                          {dayApts.slice(0, 3).map((apt) => (
                            <div key={apt.id} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: isSelected ? '#fff' : (apt.type === 'online' ? '#2563EB' : '#14B8A6') }} />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground">
            {isToday(selectedCalendarDate) ? 'Today' : format(selectedCalendarDate, 'EEEE, MMM d')}
          </h3>

          {selectedDayApts.length > 0 ? (
            <div className="space-y-3">
              {selectedDayApts.map((visit) => (
                <div key={visit.id} className="flex flex-col p-4 rounded-xl border border-border/50 bg-background hover:bg-muted/30 transition-all hover:shadow-sm gap-3">
                  <div className="flex items-start gap-3">
                    <Avatar className="w-10 h-10 shadow-sm ring-1 ring-border">
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                        {visit.patient_profiles?.name?.substring(0, 2).toUpperCase() || 'PA'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-foreground flex items-center gap-2">
                        {visit.patient_profiles?.name || 'Unknown Patient'}
                        {visit.status === 'urgent' && <Badge variant="destructive" className="h-4 px-1 py-0 text-[9px]">Urgent</Badge>}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" /> 
                        {new Date(visit.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        <span className="capitalize px-1.5 rounded bg-muted/65 text-[10px] font-medium border border-border ml-1">{visit.type}</span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <Button variant="outline" size="sm" className="flex-1 text-xs h-8" onClick={() => openRescheduleModal(visit)}>Reschedule</Button>
                    <Button 
                      size="sm"
                      className="flex-1 gap-1.5 text-xs h-8" 
                      variant={visit.status === 'completed' ? 'secondary' : (visit.type === 'online' ? 'default' : 'secondary')}
                      onClick={() => handleStatusChangeAction(visit.id, visit.status)}
                    >
                      {visit.type === 'online' && visit.status !== 'completed' ? <Video className="w-3.5 h-3.5" /> : null}
                      {visit.status === 'completed' ? 'Reopen' : (visit.type === 'online' ? 'Join Call' : 'Check In')}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => syncToGoogleCalendar(visit)}
                      title="Sync to Google Calendar"
                    >
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card className="card-healthcare">
              <CardContent className="py-12 text-center">
                <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No appointments on this day
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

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
              <div className="space-y-2 col-span-1">
                <Label>Date</Label>
                <Input type="date" value={newAppt.date} onChange={e => setNewAppt({...newAppt, date: e.target.value})} min={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="space-y-2 col-span-1">
                <Label>Duration</Label>
                <Select value={duration.toString()} onValueChange={(val) => setDuration(parseInt(val, 10))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 Minutes</SelectItem>
                    <SelectItem value="30">30 Minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {newAppt.date && (
              <div className="space-y-2 pt-2 border-t mt-4">
                <Label>Available Slots</Label>
                {loadingSlots ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Checking your schedule...
                  </div>
                ) : availableSlots.length > 0 ? (
                  <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
                    {availableSlots.map(slot => {
                      const d = new Date(slot);
                      const timeString = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      const isSelected = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`px-3 py-1.5 text-sm rounded-md transition-colors border ${isSelected ? 'bg-primary text-primary-foreground border-primary font-medium' : 'bg-background hover:bg-muted border-border'}`}
                        >
                          {timeString}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-sm text-red-500 py-2 p-3 bg-red-50 dark:bg-red-950/20 rounded-md border border-red-100 dark:border-red-900/30">
                    {slotMessage || "You have no available slots on this day."}
                  </div>
                )}
              </div>
            )}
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
              <Button type="submit" disabled={submitting || patients.length === 0 || !selectedSlot}>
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
              <div className="space-y-2 col-span-2">
                <Label>Date</Label>
                <DateSelector 
                  value={rescheduleDate} 
                  onChange={v => setRescheduleDate(v)}
                  yearsPast={1}
                  yearsFuture={5}
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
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
