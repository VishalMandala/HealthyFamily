'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useJsApiLoader, Autocomplete } from '@react-google-maps/api';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator } from '@/components/ui/password-strength';
import { checkPasswordStrength } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Pill, Store, User, MapPin, Lock, FileText, UploadCloud } from 'lucide-react';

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

export default function PharmacyRegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries: libraries
  });

  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  
  // User Details
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  
  // Pharmacy Details
  const [pharmacyName, setPharmacyName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  
  // Verification Documents
  const [licenseFile, setLicenseFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);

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

    setLoading(true);
    
    // 1. Register User in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          is_pharmacist: true
        }
      }
    });

    if (authError || !authData.user) {
      alert(authError?.message || "Failed to create account.");
      setLoading(false);
      return;
    }

    // 2. Upload verification documents if provided
    const verificationDocuments: string[] = [];
    if (licenseFile) {
      const fileExt = licenseFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${authData.user.id}/${fileName}`;
      
      const { error: uploadError } = await supabase.storage.from('pharmacy-documents').upload(filePath, licenseFile);
      if (!uploadError) {
        verificationDocuments.push(filePath);
      } else {
        console.error("Document upload error", uploadError);
      }
    }

    // 3. Create the Pharmacy & link staff using Server Action
    const { completePharmacyRegistration } = await import('@/app/actions/pharmacyRegistration');
    
    try {
      const fullAddress = [addressLine1, addressLine2, city, state, postalCode].filter(Boolean).join(', ');
      await completePharmacyRegistration({
        name: pharmacyName,
        address: fullAddress,
        contact_number: `+91${contactNumber}`,
        verification_documents: verificationDocuments,
      }, authData.user.id, `${firstName} ${lastName}`);
      
      setLoading(false);
      router.push('/pharmacy-dashboard');
      router.refresh();
    } catch (err: any) {
      setLoading(false);
      alert("Account created, but failed to setup pharmacy: " + err.message);
    }
  };

  return (
    <Card className="card-healthcare shadow-xl max-w-2xl mx-auto mt-8 border-border/50">
      <CardHeader className="space-y-1 text-center pb-8">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-emerald-600/20 to-emerald-600/5 rounded-full flex items-center justify-center mb-4 shadow-sm border border-emerald-600/10">
          <Store className="w-8 h-8 text-emerald-600" />
        </div>
        <CardTitle className="text-2xl">Pharmacy Registration</CardTitle>
        <CardDescription>
          Register your pharmacy to receive and process digital prescriptions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleRegister} className="space-y-8">
          
          {/* Personal Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <User className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Admin Details</h3>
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
          </div>
          
          {/* Pharmacy Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <Store className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Pharmacy Details</h3>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Pharmacy Name *</label>
              <Input
                placeholder="e.g. HealthGuard Pharmacy"
                value={pharmacyName}
                onChange={(e) => setPharmacyName(e.target.value)}
                required disabled={loading}
              />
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
                    placeholder="Search your address..."
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    required disabled={loading}
                  />
                </Autocomplete>
              ) : (
                <Input
                  placeholder="Shop Number, Street, Building"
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
                    <SelectValue placeholder="State" />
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
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Contact Number *</label>
              <div className="flex">
                <div className="flex items-center justify-center px-3 border border-r-0 border-input rounded-l-md bg-muted text-sm text-muted-foreground font-medium">
                  +91
                </div>
                <Input
                  type="tel"
                  placeholder="9876543210"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="rounded-l-none"
                  required disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Verification Documents */}
          <div className="space-y-4 bg-muted/30 p-4 rounded-xl border border-border mt-6">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Verification Documents</h3>
            </div>
            <p className="text-xs text-muted-foreground mb-4">Please upload a clear copy of your Pharmacy License. Formats allowed: PDF, JPG, PNG.</p>
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Pharmacy License *</label>
              <div className="flex items-center gap-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full relative overflow-hidden h-12 border-dashed"
                  disabled={loading}
                >
                  <input 
                    type="file" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setLicenseFile(e.target.files[0]);
                      }
                    }}
                    required
                  />
                  <div className="flex items-center justify-center gap-2 pointer-events-none">
                    <UploadCloud className="w-4 h-4 text-emerald-600" />
                    <span>{licenseFile ? licenseFile.name : "Upload Pharmacy License"}</span>
                  </div>
                </Button>
              </div>
            </div>
          </div>

          {/* Account Security */}
          <div className="space-y-4 bg-muted/30 p-4 rounded-xl border border-border mt-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Account Security</h3>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Account Email *</label>
              <Input
                type="email"
                placeholder="pharmacy@example.com"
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
          
          <Button type="submit" className="w-full h-12 text-base font-medium mt-8 shadow-md bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Registering...</> : 'Register Pharmacy'}
          </Button>
        </form>

        <div className="text-center text-sm mt-4">
          Already registered?{' '}
          <Link href="/pharmacy/login" className="text-emerald-600 font-medium hover:underline">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
