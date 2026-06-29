import React, { useState } from 'react';
import { formatProfileName } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useProfileStore, useDoctorStore, useAppointmentStore } from '@/lib/store';
import { APPOINTMENT_TYPES } from '@/lib/constants';
import { getDoctorAvailableSlots } from '@/app/actions/doctorDashboard';
import { Loader2 } from 'lucide-react';

export function AddAppointmentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { profiles } = useProfileStore();
  const { doctors } = useDoctorStore();
  const { addAppointment } = useAppointmentStore();

  const [profileId, setProfileId] = useState(profiles.length > 0 ? profiles[0].id : '');
  const [title, setTitle] = useState('');
  const [type, setType] = useState('doctor-visit');
  const [doctorId, setDoctorId] = useState('');
  const [hospital, setHospital] = useState('');
  const [notes, setNotes] = useState('');
  const [syncToGoogle, setSyncToGoogle] = useState(true);

  // Slot scheduling state
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [duration, setDuration] = useState(30);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotMessage, setSlotMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (!profileId && profiles.length > 0) {
      setProfileId(profiles[0].id);
    }
  }, [profiles, profileId]);

  React.useEffect(() => {
    async function fetchSlots() {
      if (!doctorId || doctorId === 'none' || !selectedDate) {
        setAvailableSlots([]);
        setSlotMessage(null);
        return;
      }
      
      setLoadingSlots(true);
      setSlotMessage(null);
      setSelectedSlot('');
      
      const res = await getDoctorAvailableSlots(doctorId, selectedDate, duration);
      if (res.success) {
        setAvailableSlots(res.slots || []);
        if (res.message) setSlotMessage(res.message);
        else if (res.slots?.length === 0) setSlotMessage("All slots are booked for this day.");
      } else {
        setAvailableSlots([]);
        setSlotMessage("Error loading availability.");
      }
      setLoadingSlots(false);
    }
    
    fetchSlots();
  }, [doctorId, selectedDate, duration]);

  const handleSave = async () => {
    // Determine the final datetime
    let finalDateTime = selectedSlot;
    if (!finalDateTime && selectedDate) {
       finalDateTime = new Date(`${selectedDate}T09:00:00`).toISOString(); // fallback if no doctor
    }

    if (!profileId || !title || !finalDateTime) return;

    const selectedDoctor = doctors.find(d => d.id === doctorId);

    const apt = {
      id: crypto.randomUUID(),
      profileId,
      title,
      type: type as any,
      doctorId: doctorId && doctorId !== 'none' ? doctorId : undefined,
      doctorName: selectedDoctor ? selectedDoctor.name : undefined,
      hospital,
      dateTime: finalDateTime,
      durationMinutes: duration,
      status: 'pending' as const,
      notes,
      reminders: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addAppointment(apt, syncToGoogle);
    onOpenChange(false);
    
    // Reset form
    setProfileId('');
    setTitle('');
    setType('doctor-visit');
    setDoctorId('');
    setHospital('');
    setSelectedDate('');
    setSelectedSlot('');
    setNotes('');
    setSyncToGoogle(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule Appointment</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Patient Profile</Label>
            <Select value={profileId} onValueChange={(val) => setProfileId(val || '')}>
              <SelectTrigger>
                <SelectValue placeholder="Select patient">
                  {(val: any) => {
                    if (!val) return null;
                    const p = profiles.find(p => p.id === val);
                    return p ? ([p.firstName, p.lastName].filter(Boolean).join(' ') || 'Unknown Patient') : null;
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {profiles.map(p => {
                  const displayName = [p.firstName, p.lastName].filter(Boolean).join(' ') || 'Unknown Patient';
                  return <SelectItem key={p.id} value={p.id}>{displayName}</SelectItem>;
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Title</Label>
            <Select 
              value={['General Checkup', 'Follow-up', 'Consultation', 'Vaccination', 'Lab Test'].includes(title) ? title : (title ? 'Other' : '')} 
              onValueChange={(val) => {
                if (val === 'Other') setTitle('Other Appointment');
                else setTitle(val || '');
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select appointment title" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="General Checkup">General Checkup</SelectItem>
                <SelectItem value="Follow-up">Follow-up</SelectItem>
                <SelectItem value="Consultation">Consultation</SelectItem>
                <SelectItem value="Vaccination">Vaccination</SelectItem>
                <SelectItem value="Lab Test">Lab Test</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
            {!['General Checkup', 'Follow-up', 'Consultation', 'Vaccination', 'Lab Test', ''].includes(title) && (
              <Input 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                placeholder="Enter custom title" 
                className="mt-2"
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={(val) => setType(val || 'doctor-visit')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type">
                    {(val: any) => {
                      if (!val) return null;
                      const t = APPOINTMENT_TYPES.find(t => t.value === val);
                      return t ? (
                        <span className="flex items-center gap-2">
                          <span>{t.icon}</span> {t.label}
                        </span>
                      ) : null;
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>
                      <span className="flex items-center gap-2">
                        <span>{t.icon}</span> {t.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Doctor (Optional)</Label>
              <Select value={doctorId} onValueChange={(val) => setDoctorId(val || '')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select doctor">
                    {(val: any) => {
                      if (!val) return null;
                      if (val === 'none') return 'None';
                      const d = doctors.find(d => d.id === val);
                      return d ? d.name : null;
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {doctors.map(d => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-4 rounded-xl border border-border p-4 bg-muted/20">
            <h4 className="text-sm font-semibold text-foreground border-b pb-2">Scheduling Details</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Select Date</Label>
                <Input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="space-y-2">
                <Label>Duration</Label>
                <Select value={duration.toString()} onValueChange={(val) => setDuration(parseInt(val || '30', 10))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 Minutes</SelectItem>
                    <SelectItem value="30">30 Minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {doctorId && doctorId !== 'none' && selectedDate && (
              <div className="space-y-2 pt-2 border-t mt-4">
                <Label>Available Slots</Label>
                {loadingSlots ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Checking working hours...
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
                    {slotMessage || "This time is not available for working hours of doctor"}
                  </div>
                )}
              </div>
            )}
            
            {(!doctorId || doctorId === 'none') && (
              <div className="space-y-2 pt-2 border-t mt-4">
                <Label>Time (No Doctor Selected)</Label>
                <Input type="time" onChange={(e) => {
                  if (selectedDate) {
                    const [h, m] = e.target.value.split(':');
                    const d = new Date(selectedDate);
                    d.setHours(parseInt(h), parseInt(m), 0, 0);
                    setSelectedSlot(d.toISOString());
                  }
                }} />
                <p className="text-xs text-muted-foreground">Manual time selection as no specific doctor is chosen.</p>
              </div>
            )}
          </div>
          
          <div className="grid grid-cols-1 gap-4">
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Doctor (Optional)</Label>
              <Select value={doctorId} onValueChange={(val) => setDoctorId(val || '')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select doctor">
                    {(val: any) => {
                      if (!val) return null;
                      if (val === 'none') return 'None';
                      const d = doctors.find(d => d.id === val);
                      return d ? d.name : null;
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {doctors.map(d => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Hospital / Location</Label>
              <Input value={hospital} onChange={e => setHospital(e.target.value)} placeholder="Clinic name or location" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any specific instructions" />
          </div>
        </div>
        <div className="flex items-center space-x-2 py-2">
          <Switch 
            id="sync-calendar" 
            checked={syncToGoogle} 
            onCheckedChange={setSyncToGoogle} 
          />
          <Label htmlFor="sync-calendar" className="cursor-pointer">
            Automatically sync to Google Calendar
          </Label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={!profileId || !title || !selectedDate || (!selectedSlot && doctorId !== 'none')}>Schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
