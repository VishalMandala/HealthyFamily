'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { getDoctorSettings, updateDoctorProfile, updateDoctorFees, updateDoctorWorkingHours, updateDoctorBookingLinks } from '@/app/actions/doctorDashboard';
import { Calendar, Link as LinkIcon, Globe } from 'lucide-react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const SPECIALIZATIONS = [
  'General Practice',
  'Cardiology',
  'Dermatology',
  'Endocrinology',
  'Gastroenterology',
  'Gynecology',
  'Nephrology',
  'Neurology',
  'Oncology',
  'Ophthalmology',
  'Orthopedics',
  'Otolaryngology (ENT)',
  'Pediatrics',
  'Psychiatry',
  'Pulmonology',
  'Radiology',
  'Rheumatology',
  'Urology',
  'Anesthesiology',
  'Emergency Medicine',
  'Family Medicine',
  'Internal Medicine',
  'Obstetrics',
  'Pathology',
  'Physical Medicine & Rehabilitation',
  'Plastic Surgery',
  'General Surgery',
  'Vascular Surgery',
  'Dentistry',
  'Ayurveda',
  'Homeopathy',
];

const QUALIFICATIONS = [
  'MBBS',
  'MD',
  'MS',
  'DNB',
  'DM',
  'MCh',
  'FRCS',
  'MRCP',
  'BDS',
  'MDS',
  'BAMS',
  'BHMS',
  'DO',
  'PhD',
  'MPH',
  'MBA (Healthcare)',
  'FCPS',
  'DCH',
  'DGO',
  'DA',
  'DMRD',
];

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

export default function DoctorSettingsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFees, setSavingFees] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [savingLinks, setSavingLinks] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [initialFee, setInitialFee] = useState<number>(500);
  const [followupFee, setFollowupFee] = useState<number>(300);
  
  const [calendlyLink, setCalendlyLink] = useState('');
  const [googleCalendarLink, setGoogleCalendarLink] = useState('');

  const [workingHours, setWorkingHours] = useState<Record<string, { active: boolean; start: string; end: string }>>({
    monday: { active: true, start: '09:00', end: '17:00' },
    tuesday: { active: true, start: '09:00', end: '17:00' },
    wednesday: { active: true, start: '09:00', end: '17:00' },
    thursday: { active: true, start: '09:00', end: '17:00' },
    friday: { active: true, start: '09:00', end: '17:00' },
    saturday: { active: false, start: '10:00', end: '14:00' },
    sunday: { active: false, start: '10:00', end: '14:00' },
  });

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      const res = await getDoctorSettings();
      if (!res.success || !res.profile) {
        setLoading(false);
        return;
      }

      setProfile(res.profile);
      setName(res.profile.name || '');
      setSpecialization(res.profile.specialization || '');
      setQualifications(res.profile.qualification ? res.profile.qualification.split(',').map((q: string) => q.trim()).filter(Boolean) : []);
      setBio(res.profile.bio || '');
      
      const fees = res.profile.consultation_fees || {};
      setInitialFee(fees.initial || 500);
      setFollowupFee(fees.followup || 300);
      
      const links = res.profile.booking_links || {};
      setCalendlyLink(links.calendly || '');
      setGoogleCalendarLink(links.google || '');
      
      if (res.profile.working_hours && Object.keys(res.profile.working_hours).length > 0) {
        // Normalize saved data to our expected shape
        const saved = res.profile.working_hours;
        const normalized: Record<string, { active: boolean; start: string; end: string }> = {};
        for (const day of DAYS) {
          if (saved[day]) {
            normalized[day] = {
              active: saved[day].active ?? saved[day].isWorking ?? false,
              start: saved[day].start ?? saved[day].startTime ?? '09:00',
              end: saved[day].end ?? saved[day].endTime ?? '17:00',
            };
          } else {
            normalized[day] = { active: false, start: '09:00', end: '17:00' };
          }
        }
        setWorkingHours(normalized);
      }
      
      setLoading(false);
    }
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);

    const res = await updateDoctorProfile(profile.id, {
      name,
      specialization,
      qualification: qualifications.join(', '),
      bio,
    });

    if (!res.success) {
      toast.error('Failed to save profile: ' + res.error);
    } else {
      toast.success('Profile saved successfully!');
    }
    setSavingProfile(false);
  };

  const handleSaveFees = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (initialFee < 0 || followupFee < 0) {
      toast.error('Consultation fees cannot be negative.');
      return;
    }

    setSavingFees(true);

    const res = await updateDoctorFees(profile.id, {
      initial: Number(initialFee),
      followup: Number(followupFee),
    });

    if (!res.success) {
      toast.error('Failed to update fees: ' + res.error);
    } else {
      toast.success('Consultation fees updated successfully!');
    }
    setSavingFees(false);
  };

  const handleSaveWorkingHours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingHours(true);

    // Normalize to the canonical shape that getDoctorAvailableSlots expects
    const normalized: Record<string, { isWorking: boolean; startTime: string; endTime: string; active: boolean; start: string; end: string }> = {};
    for (const day of DAYS) {
      normalized[day] = {
        // Canonical keys (for slot generation)
        isWorking: workingHours[day].active,
        startTime: workingHours[day].start,
        endTime: workingHours[day].end,
        // Also save the Settings-page keys (for loading back)
        active: workingHours[day].active,
        start: workingHours[day].start,
        end: workingHours[day].end,
      };
    }

    const res = await updateDoctorWorkingHours(normalized);
    if (!res.success) {
      toast.error('Failed to update working hours: ' + res.error);
    } else {
      toast.success('Working hours updated — your calendar and patient booking slots will reflect these changes.');
    }
    setSavingHours(false);
  };

  const handleSaveLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingLinks(true);

    const res = await updateDoctorBookingLinks(profile.id, {
      calendly: calendlyLink,
      google: googleCalendarLink,
    });

    if (!res.success) {
      toast.error('Failed to update booking integrations: ' + res.error);
    } else {
      toast.success('Booking integrations updated successfully!');
    }
    setSavingLinks(false);
  };

  const handleFeeChange = (setter: React.Dispatch<React.SetStateAction<number>>) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setter(val < 0 ? 0 : val);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your professional profile and preferences.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="card-healthcare md:col-span-2">
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Manage your app interface preferences.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-lg border">
              <div className="flex items-center gap-3">
                <Globe className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-foreground">Language</p>
                  <p className="text-xs text-muted-foreground">Select your preferred app language</p>
                </div>
              </div>
              <LanguageSwitcher />
            </div>
          </CardContent>
        </Card>
        <Card className="card-healthcare">
          <CardHeader>
            <CardTitle>Professional Profile</CardTitle>
            <CardDescription>Update your contact and professional details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input 
                  id="name" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="specialization">Specialization</Label>
                <Select value={specialization} onValueChange={(val) => setSpecialization(val || '')}>
                  <SelectTrigger id="specialization">
                    <SelectValue placeholder="Select specialization" />
                  </SelectTrigger>
                  <SelectContent>
                    {SPECIALIZATIONS.map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qualification">Qualifications</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {qualifications.map((q) => (
                    <div key={q} className="bg-primary/10 text-primary text-xs font-semibold px-2 py-1 rounded-md flex items-center gap-1">
                      {q}
                      <button 
                        type="button" 
                        onClick={() => setQualifications(qualifications.filter(item => item !== q))}
                        className="text-primary hover:text-primary/70"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <Select 
                  value="" 
                  onValueChange={(val) => {
                    if (val && !qualifications.includes(val)) {
                      setQualifications([...qualifications, val]);
                    }
                  }}
                >
                  <SelectTrigger id="qualification">
                    <SelectValue placeholder="Add qualification..." />
                  </SelectTrigger>
                  <SelectContent>
                    {QUALIFICATIONS.filter(q => !qualifications.includes(q)).map(q => (
                      <SelectItem key={q} value={q}>{q}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Professional Bio</Label>
                <textarea 
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a brief professional summary..."
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <Button type="submit" className="w-full gap-2 mt-4" disabled={savingProfile}>
                {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="card-healthcare">
          <CardHeader>
            <CardTitle>Consultation Setup</CardTitle>
            <CardDescription>Configure your fees and working hours.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveFees} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="initial_fee">Initial Consultation Fee (₹)</Label>
                <Input 
                  id="initial_fee" 
                  type="number" 
                  min="0"
                  step="1"
                  value={initialFee} 
                  onChange={handleFeeChange(setInitialFee)} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="followup_fee">Follow-up Fee (₹)</Label>
                <Input 
                  id="followup_fee" 
                  type="number" 
                  min="0"
                  step="1"
                  value={followupFee} 
                  onChange={handleFeeChange(setFollowupFee)} 
                  required 
                />
              </div>
              <Button type="submit" className="w-full gap-2 mt-4" variant="secondary" disabled={savingFees}>
                {savingFees ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Update Fees
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="card-healthcare md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><LinkIcon className="w-5 h-5" /> External Booking Integrations</CardTitle>
            <CardDescription>Connect your Google Calendar or Calendly to let patients book directly into your schedule.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveLinks} className="space-y-4">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="calendlyLink" className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-blue-500" /> Calendly Link
                  </Label>
                  <Input 
                    id="calendlyLink" 
                    placeholder="https://calendly.com/your-name" 
                    value={calendlyLink} 
                    onChange={(e) => setCalendlyLink(e.target.value)} 
                  />
                  <p className="text-xs text-muted-foreground">Patients will be redirected here to book appointments.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="googleLink" className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-orange-500" /> Google Calendar Appointment Scheduling
                  </Label>
                  <Input 
                    id="googleLink" 
                    placeholder="https://calendar.google.com/calendar/u/0/appointments/schedules/..." 
                    value={googleCalendarLink} 
                    onChange={(e) => setGoogleCalendarLink(e.target.value)} 
                  />
                  <p className="text-xs text-muted-foreground">Link to your Google Calendar public booking page.</p>
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <Button type="submit" className="gap-2 w-full md:w-auto" disabled={savingLinks}>
                  {savingLinks ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Integrations
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="card-healthcare md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock className="w-5 h-5" /> Working Hours</CardTitle>
            <CardDescription>Set your weekly availability. These hours directly control which appointment slots patients can book and are reflected in your calendar.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveWorkingHours} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {DAYS.map((day) => (
                  <div key={day} className={`flex flex-col gap-2 p-3 border rounded-lg transition-colors ${workingHours[day].active ? 'bg-primary/5 border-primary/20' : 'bg-muted/20 border-border'}`}>
                    <div className="flex items-center justify-between">
                      <Label className="capitalize font-semibold">{day}</Label>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={workingHours[day].active}
                          onChange={(e) => setWorkingHours({...workingHours, [day]: {...workingHours[day], active: e.target.checked}})}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                      </label>
                    </div>
                    {workingHours[day].active ? (
                      <div className="flex items-center gap-2 mt-1">
                        <Input 
                          type="time" 
                          value={workingHours[day].start} 
                          onChange={(e) => setWorkingHours({...workingHours, [day]: {...workingHours[day], start: e.target.value}})}
                          className="px-2 h-8 text-xs"
                        />
                        <span className="text-muted-foreground text-xs">–</span>
                        <Input 
                          type="time" 
                          value={workingHours[day].end} 
                          onChange={(e) => setWorkingHours({...workingHours, [day]: {...workingHours[day], end: e.target.value}})}
                          className="px-2 h-8 text-xs"
                        />
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground py-1.5 mt-1 italic">Not available</div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end mt-4">
                <Button type="submit" className="gap-2 w-full md:w-auto" disabled={savingHours}>
                  {savingHours ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Working Hours
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
