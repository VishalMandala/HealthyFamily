'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore, useDoctorStore } from '@/lib/store';
import { Save } from 'lucide-react';

export default function DoctorSettingsPage() {
  const { user } = useAuthStore();
  const { doctors } = useDoctorStore();
  
  const profile = doctors.find(d => d.authUserId === user?.id);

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
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" defaultValue={profile?.name || user?.name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="specialization">Specialization</Label>
              <Input id="specialization" defaultValue={profile?.specialization || ''} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qualification">Qualifications</Label>
              <Input id="qualification" defaultValue={profile?.qualification || ''} placeholder="e.g. MBBS, MD" />
            </div>
            <Button className="w-full gap-2 mt-4">
              <Save className="w-4 h-4" /> Save Profile
            </Button>
          </CardContent>
        </Card>

        <Card className="card-healthcare">
          <CardHeader>
            <CardTitle>Consultation Setup</CardTitle>
            <CardDescription>Configure your fees and working hours.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="initial_fee">Initial Consultation Fee (₹)</Label>
              <Input id="initial_fee" type="number" defaultValue={profile?.consultationFees?.initial || 500} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="followup_fee">Follow-up Fee (₹)</Label>
              <Input id="followup_fee" type="number" defaultValue={profile?.consultationFees?.followup || 300} />
            </div>
            <Button className="w-full gap-2 mt-4" variant="secondary">
              <Save className="w-4 h-4" /> Update Fees
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
