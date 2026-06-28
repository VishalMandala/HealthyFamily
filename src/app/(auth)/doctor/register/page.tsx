'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator } from '@/components/ui/password-strength';
import { checkPasswordStrength } from '@/lib/utils';
import { useJsApiLoader, Autocomplete } from '@react-google-maps/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Eye, EyeOff, Search, User, Briefcase, MapPin, Shield, Stethoscope, Loader2, BriefcaseMedical, Lock, UploadCloud, FileText } from 'lucide-react';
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

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
];

const libraries: ("places")[] = ["places"];

export default function DoctorRegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries: libraries
  });

  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  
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
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [degreeFile, setDegreeFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [govIdFile, setGovIdFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  
  // Google Maps Autocomplete has been disabled because the legacy class 
  // is no longer available for new Google Cloud projects created after March 2025.

  const onPlaceChanged = () => {
    if (autocomplete !== null) {
      const place = autocomplete.getPlace();
      
      let newAddress1 = '';
      let newCity = '';
      let newState = '';
      let newZip = '';

      if (place.address_components) {
        for (const component of place.address_components) {
          const componentType = component.types[0];
          
          switch (componentType) {
            case 'street_number':
              newAddress1 = `${component.long_name} ${newAddress1}`;
              break;
            case 'route':
              newAddress1 += component.long_name;
              break;
            case 'locality':
              newCity = component.long_name;
              break;
            case 'administrative_area_level_1':
              newState = component.long_name;
              break;
            case 'postal_code':
              newZip = component.long_name;
              break;
          }
        }
      }
      
      if (!newAddress1 && place.name) {
        newAddress1 = place.name;
      }
      
      setAddressLine1(newAddress1.trim());
      if (newCity) setCity(newCity);
      if (newState) setState(newState);
      if (newZip) setPostalCode(newZip.replace(/\D/g, '').slice(0, 6));
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!checkPasswordStrength(password).isStrong) {
      alert("Please ensure your password meets all strength requirements.");
      return;
    }
    
    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }
    
    // Validate Official Email (Temporarily Disabled)
    // const freeEmailDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com', 'icloud.com'];
    // const emailDomain = email.split('@')[1]?.toLowerCase();
    // 
    // if (emailDomain && freeEmailDomains.includes(emailDomain)) {
    //   alert("Please use your official hospital or clinic email address to register. Personal emails are not accepted for provider accounts.");
    //   return;
    // }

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

    // 2. Upload verification documents if provided
    let verificationDocuments: string[] = [];
    
    try {
      if (degreeFile) {
        const fileExt = degreeFile.name.split('.').pop();
        const filePath = `${authData.user.id}/degree.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('doctor-documents').upload(filePath, degreeFile);
        if (!uploadError) verificationDocuments.push(filePath);
      }
      if (licenseFile) {
        const fileExt = licenseFile.name.split('.').pop();
        const filePath = `${authData.user.id}/license.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('doctor-documents').upload(filePath, licenseFile);
        if (!uploadError) verificationDocuments.push(filePath);
      }
      if (govIdFile) {
        const fileExt = govIdFile.name.split('.').pop();
        const filePath = `${authData.user.id}/govid.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('doctor-documents').upload(filePath, govIdFile);
        if (!uploadError) verificationDocuments.push(filePath);
      }
    } catch (e) {
      console.error("Document upload error", e);
    }

    // 3. Create the Doctor Profile using Server Action (bypasses RLS constraints)
    const { completeDoctorRegistration } = await import('@/app/actions/doctorRegistration');
    
    try {
      await completeDoctorRegistration({
        auth_user_id: authData.user.id,
        name: `Dr. ${firstName} ${lastName}`,
        specialization: specialization,
        qualification: qualification,
        phone: `+91${phone}`,
        email: email,
        address_line1: addressLine1,
        address_line2: addressLine2,
        postal_code: postalCode,
        city: city,
        state: state,
        medical_license_number: medicalLicense,
        verification_documents: verificationDocuments
      });
      
      setLoading(false);
      router.push('/doctor-dashboard');
      router.refresh();
    } catch (err: any) {
      setLoading(false);
      alert("Account created, but failed to create doctor profile: " + err.message);
    }
  };

  return (
    <Card className="card-healthcare shadow-xl max-w-2xl mx-auto mt-8 border-border/50">
      <CardHeader className="space-y-1 text-center pb-8">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-4 shadow-sm border border-primary/10">
          <Stethoscope className="w-8 h-8 text-primary" />
        </div>
        <CardTitle className="text-2xl">Doctor Registration</CardTitle>
        <CardDescription>
          Join the HealthyFamily provider network
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleRegister} className="space-y-8">
          
          {/* Personal Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <User className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Personal Information</h3>
            </div>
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
              <label className="text-sm font-medium leading-none">Phone *</label>
              <div className="flex">
                <div className="flex items-center justify-center px-3 border border-r-0 border-input rounded-l-md bg-muted text-sm text-muted-foreground font-medium">
                  +91
                </div>
                <Input
                  type="tel"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="rounded-l-none"
                  required disabled={loading}
                />
              </div>
            </div>
          </div>
          
          {/* Professional Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <BriefcaseMedical className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Professional Details</h3>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Specialization *</label>
              <Select value={specialization} onValueChange={(val) => setSpecialization(val || 'general')} disabled={loading}>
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
          </div>

          {/* Practice Address */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <MapPin className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Clinic / Practice Address</h3>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Address Line 1 *</label>
              {isLoaded ? (
                <Autocomplete
                  onLoad={(autoC) => setAutocomplete(autoC)}
                  onPlaceChanged={onPlaceChanged}
                  options={{ componentRestrictions: { country: "in" } }}
                >
                  <Input
                    placeholder="Search your clinic address..."
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    required disabled={loading}
                  />
                </Autocomplete>
              ) : (
                <Input
                  placeholder="Street, Building, Clinic Name"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  required disabled={loading}
                />
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Address Line 2 (Optional)</label>
              <Input
                placeholder="Locality, Landmark"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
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
                <Select value={state} onValueChange={(val) => setState(val || '')} disabled={loading} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select State" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Pin Code *</label>
                <Input
                  placeholder="123456"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Verification Documents */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <Shield className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Verification Documents</h3>
            </div>
            <p className="text-xs text-muted-foreground">Please upload clear copies of the following documents. Formats allowed: PDF, JPG, PNG.</p>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Medical Degree Certificate *</label>
                <div className="flex items-center gap-4">
                  <Input 
                    type="file" 
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setDegreeFile(e.target.files?.[0] || null)}
                    required disabled={loading} 
                    className="file:bg-muted file:text-muted-foreground file:border-0 file:rounded-md file:px-4 file:py-1 hover:file:bg-muted/80"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">State Medical Council Registration *</label>
                <div className="flex items-center gap-4">
                  <Input 
                    type="file" 
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setLicenseFile(e.target.files?.[0] || null)}
                    required disabled={loading} 
                    className="file:bg-muted file:text-muted-foreground file:border-0 file:rounded-md file:px-4 file:py-1 hover:file:bg-muted/80"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Government Photo ID (Passport/Aadhaar/License) *</label>
                <div className="flex items-center gap-4">
                  <Input 
                    type="file" 
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setGovIdFile(e.target.files?.[0] || null)}
                    required disabled={loading} 
                    className="file:bg-muted file:text-muted-foreground file:border-0 file:rounded-md file:px-4 file:py-1 hover:file:bg-muted/80"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Account Security */}
          <div className="space-y-4 bg-muted/30 p-4 rounded-xl border border-border mt-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Account Security</h3>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Account Email *</label>
              <Input
                type="email"
                placeholder="doctor@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required disabled={loading}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Password *</label>
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required disabled={loading}
                />
                <PasswordStrengthIndicator password={password} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Confirm Password *</label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required disabled={loading}
                />
              </div>
            </div>
          </div>
          
          <Button type="submit" className="w-full h-12 text-base font-medium mt-8 shadow-md" disabled={loading}>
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
