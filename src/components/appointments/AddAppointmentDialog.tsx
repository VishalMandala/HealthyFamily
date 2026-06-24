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
  const [dateTime, setDateTime] = useState('');
  const [notes, setNotes] = useState('');
  const [syncToGoogle, setSyncToGoogle] = useState(true);

  React.useEffect(() => {
    if (!profileId && profiles.length > 0) {
      setProfileId(profiles[0].id);
    }
  }, [profiles, profileId]);

  const handleSave = async () => {
    if (!profileId || !title || !dateTime) return;

    const selectedDoctor = doctors.find(d => d.id === doctorId);

    const apt = {
      id: crypto.randomUUID(),
      profileId,
      title,
      type: type as any,
      doctorId: doctorId && doctorId !== 'none' ? doctorId : undefined,
      doctorName: selectedDoctor ? selectedDoctor.name : undefined,
      hospital,
      dateTime: new Date(dateTime).toISOString(),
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
    setDateTime('');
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
                <SelectValue placeholder="Select patient" />
              </SelectTrigger>
              <SelectContent>
                {profiles.map(p => {
                  const formattedName = formatProfileName(p)
                    .split(/[._-]/)
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ');
                  return <SelectItem key={p.id} value={p.id}>{formattedName}</SelectItem>;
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
                  <SelectValue placeholder="Select type" />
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
              <Label>Date & Time</Label>
              <Input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Doctor (Optional)</Label>
              <Select value={doctorId} onValueChange={(val) => setDoctorId(val || '')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select doctor" />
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
          <Button onClick={handleSave} disabled={!profileId || !title || !dateTime}>Schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
