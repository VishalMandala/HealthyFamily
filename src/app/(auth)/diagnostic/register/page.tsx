'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator } from '@/components/ui/password-strength';
import { checkPasswordStrength } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Microscope, Building, MapPin, Shield, FileText, UploadCloud } from 'lucide-react';
import { completeDiagnosticRegistration } from '@/app/actions/diagnosticRegistration';
import { useJsApiLoader, Autocomplete } from '@react-google-maps/api';

const libraries: ("places")[] = ["places"];

export default function DiagnosticRegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries: libraries
  });

  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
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
      if (newZip) setPostalCode(newZip);
    } else {
      console.log('Autocomplete is not loaded yet!');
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
          first_name: name,
          is_diagnostic: true // Help identify them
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
      
      const { error: uploadError } = await supabase.storage.from('diagnostic-documents').upload(filePath, licenseFile);
      if (!uploadError) {
        verificationDocuments.push(filePath);
      } else {
        console.error("Document upload error", uploadError);
      }
    }

    // 3. Create the Diagnostic Center Profile
    try {
      await completeDiagnosticRegistration({
        auth_user_id: authData.user.id,
        name: name,
        phone: `+91${phone}`,
        email: email,
        address_line1: addressLine1,
        postal_code: postalCode,
        city: city,
        state: state,
        license_number: licenseNumber,
        verification_documents: verificationDocuments
      });
      
      setLoading(false);
      router.push('/diagnostic-dashboard');
      router.refresh();
    } catch (err: any) {
      setLoading(false);
      alert("Account created, but failed to create diagnostic profile: " + err.message);
    }
  };

  return (
    <Card className="card-healthcare shadow-xl max-w-2xl mx-auto mt-8 border-border/50">
      <CardHeader className="space-y-1 text-center pb-8">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-4 shadow-sm border border-primary/10">
          <Microscope className="w-8 h-8 text-primary" />
        </div>
        <CardTitle className="text-2xl">Diagnostic Center Registration</CardTitle>
        <CardDescription>
          Join the HealthyFamily diagnostic network
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleRegister} className="space-y-8">
          
          {/* Organization Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <Building className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Organization Information</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium">Diagnostic Center Name *</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required disabled={loading} placeholder="e.g. Apollo Diagnostics" />
              </div>
              <div className="space-y-2 flex flex-col justify-end">
                <label className="text-sm font-medium">Official Email *</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading} placeholder="lab@example.com" />
              </div>
              <div className="space-y-2 flex flex-col justify-end">
                <label className="text-sm font-medium">Phone Number *</label>
                <div className="flex">
                  <div className="flex items-center px-3 border border-r-0 rounded-l-md bg-muted text-muted-foreground text-sm">+91</div>
                  <Input 
                    type="tel" 
                    pattern="[0-9]{10}"
                    value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} 
                    required disabled={loading} className="rounded-l-none" placeholder="9876543210"
                  />
                </div>
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium">License / Registration Number *</label>
                <Input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} required disabled={loading} placeholder="e.g. NABL-12345" />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <MapPin className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Diagnostic Center Location</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium">Address Line 1 *</label>
                {isLoaded ? (
                  <Autocomplete
                    onLoad={(autoC) => setAutocomplete(autoC)}
                    onPlaceChanged={onPlaceChanged}
                    options={{ componentRestrictions: { country: "in" } }}
                  >
                    <Input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} required disabled={loading} placeholder="Search your address..." />
                  </Autocomplete>
                ) : (
                  <Input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} required disabled={loading} placeholder="Shop Number, Street, Building" />
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">City *</label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} required disabled={loading} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">State *</label>
                <Input value={state} onChange={(e) => setState(e.target.value)} required disabled={loading} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">PIN Code *</label>
                <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required disabled={loading} />
              </div>
            </div>
          </div>

          {/* Verification Documents */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <FileText className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Verification Documents</h3>
            </div>
            <p className="text-xs text-muted-foreground mb-4">Please upload a clear copy of your Diagnostic Center Registration / License. Formats allowed: PDF, JPG, PNG.</p>
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Registration Certificate *</label>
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
                    <UploadCloud className="w-4 h-4 text-primary" />
                    <span>{licenseFile ? licenseFile.name : "Upload Registration Certificate"}</span>
                  </div>
                </Button>
              </div>
            </div>
          </div>

          {/* Security */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
              <Shield className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Account Security</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Password *</label>
                <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required disabled={loading} />
                {password && <PasswordStrengthIndicator password={password} />}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Confirm Password *</label>
                <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={loading} />
              </div>
            </div>
          </div>
          
          <Button type="submit" className="w-full h-12 text-base font-medium mt-6" disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating Account...</> : 'Complete Registration'}
          </Button>
        </form>

        <div className="text-center text-sm mt-8 border-t pt-6">
          Already have an account?{' '}
          <Link href="/diagnostic/login" className="text-primary font-medium hover:underline">
            Sign in instead
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
