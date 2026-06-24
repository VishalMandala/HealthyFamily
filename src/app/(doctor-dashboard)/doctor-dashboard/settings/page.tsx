'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getDoctorSettings, updateDoctorProfile, updateDoctorFees } from '@/app/actions/doctorDashboard';

export default function DoctorSettingsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFees, setSavingFees] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualification, setQualification] = useState('');
  const [bio, setBio] = useState('');
  const [initialFee, setInitialFee] = useState<number>(500);
  const [followupFee, setFollowupFee] = useState<number>(300);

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
      setQualification(res.profile.qualification || '');
      setBio(res.profile.bio || '');
      
      const fees = res.profile.consultation_fees || {};
      setInitialFee(fees.initial || 500);
      setFollowupFee(fees.followup || 300);
      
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
      qualification,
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
                <Input 
                  id="specialization" 
                  value={specialization} 
                  onChange={(e) => setSpecialization(e.target.value)} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="qualification">Qualifications</Label>
                <Input 
                  id="qualification" 
                  value={qualification} 
                  onChange={(e) => setQualification(e.target.value)} 
                  placeholder="e.g. MBBS, MD" 
                  required 
                />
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
                  value={initialFee} 
                  onChange={(e) => setInitialFee(Number(e.target.value))} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="followup_fee">Follow-up Fee (₹)</Label>
                <Input 
                  id="followup_fee" 
                  type="number" 
                  value={followupFee} 
                  onChange={(e) => setFollowupFee(Number(e.target.value))} 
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
      </div>
    </div>
  );
}
