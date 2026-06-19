'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Stethoscope } from 'lucide-react';
import type { DoctorSpecialization } from '@/lib/types';

const SPECIALIZATIONS: { value: DoctorSpecialization; label: string }[] = [
  { value: 'general', label: 'General Physician' },
  { value: 'pediatrics', label: 'Pediatrics' },
  { value: 'cardiology', label: 'Cardiology' },
  { value: 'dermatology', label: 'Dermatology' },
  { value: 'orthopedics', label: 'Orthopedics' },
  { value: 'gynecology', label: 'Gynecology' },
  { value: 'neurology', label: 'Neurology' },
  { value: 'ophthalmology', label: 'Ophthalmology' },
  { value: 'ent', label: 'ENT' },
  { value: 'psychiatry', label: 'Psychiatry' },
  { value: 'dentistry', label: 'Dentistry' },
  { value: 'pulmonology', label: 'Pulmonology' },
  { value: 'gastroenterology', label: 'Gastroenterology' },
  { value: 'endocrinology', label: 'Endocrinology' },
  { value: 'nephrology', label: 'Nephrology' },
  { value: 'urology', label: 'Urology' },
  { value: 'oncology', label: 'Oncology' },
  { value: 'other', label: 'Other' },
];

export default function DoctorRegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [specialization, setSpecialization] = useState('general');
  const [qualification, setQualification] = useState('');
  const [medicalLicense, setMedicalLicense] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate Official Email
    const freeEmailDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com', 'icloud.com'];
    const emailDomain = email.split('@')[1]?.toLowerCase();
    
    if (emailDomain && freeEmailDomains.includes(emailDomain)) {
      alert("Please use your official hospital or clinic email address to register. Personal emails are not accepted for provider accounts.");
      return;
    }

    setLoading(true);
    
    // 1. Register User in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          is_doctor: true // Help identify them as a doctor in triggers
        }
      }
    });

    if (authError || !authData.user) {
      alert(authError?.message || "Failed to create account.");
      setLoading(false);
      return;
    }

    // 2. Create the Doctor Profile with 'pending' verification status
    const { error: dbError } = await supabase.from('doctors').insert({
      auth_user_id: authData.user.id,
      name: `Dr. ${firstName} ${lastName}`,
      specialization: specialization,
      qualification: qualification,
      phone: phone,
      email: email,
      city: city,
      state: state,
      medical_license_number: medicalLicense,
      verification_status: 'pending'
    });

    setLoading(false);

    if (dbError) {
      alert("Account created, but failed to create doctor profile: " + dbError.message);
    } else {
      router.push('/doctor-dashboard');
      router.refresh();
    }
  };

  return (
    <Card className="border-border shadow-lg max-w-2xl mx-auto mt-8">
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
          <Stethoscope className="w-6 h-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Doctor Registration</CardTitle>
        <CardDescription>
          Join the HealthyFamily provider network
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">First Name *</label>
              <Input
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Last Name *</label>
              <Input
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required disabled={loading}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Specialization *</label>
            <Select value={specialization} onValueChange={setSpecialization} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder="Select Specialization" />
              </SelectTrigger>
              <SelectContent>
                {SPECIALIZATIONS.map(s => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Qualifications *</label>
              <Input
                placeholder="e.g. MBBS, MD"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                required disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Medical License No. *</label>
              <Input
                placeholder="e.g. MED-12345"
                value={medicalLicense}
                onChange={(e) => setMedicalLicense(e.target.value)}
                required disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Phone *</label>
              <Input
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">City *</label>
              <Input
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">State *</label>
              <Input
                placeholder="State"
                value={state}
                onChange={(e) => setState(e.target.value)}
                required disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t mt-4 pt-4">
            <label className="text-sm font-medium leading-none">Account Email *</label>
            <Input
              type="email"
              placeholder="doctor@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Password *</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required disabled={loading}
            />
          </div>
          
          <Button type="submit" className="w-full h-11 text-base font-medium mt-4" disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Registering...</> : 'Apply for Provider Account'}
          </Button>
        </form>

        <div className="text-center text-sm mt-4">
          Already a registered provider?{' '}
          <Link href="/doctor/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
