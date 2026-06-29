import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, Phone, Activity, FileText } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

interface PageProps {
  params: {
    token: string;
  };
}

export default async function EmergencyVaultPage({ params }: PageProps) {
  const { token } = params;
  
  if (!token) {
    notFound();
  }

  // We must use service_role client because this is a public page and the emergency_access_tokens
  // are protected by RLS for the user only. Alternatively, we use an admin client or a specific edge function.
  // For simplicity, we bypass RLS here on the server side using the service role key if available, or just regular client 
  // since the user isn't logged in. Wait, we need the service role key to query.
  
  // Actually, we can just use the standard server client but we need to ensure we can read the token.
  // Since we don't have the service_role key readily accessible in createClient without tweaking it, 
  // let's use the standard supabase client but use admin auth or just a raw fetch if needed.
  // Assuming createClient() uses the anon key, RLS will block it. Let's create a custom admin client.
  
  const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 1. Validate Token
  const { data: tokenData, error: tokenError } = await supabaseAdmin
    .from('emergency_access_tokens')
    .select('user_id, expires_at')
    .eq('token', token)
    .single();

  if (tokenError || !tokenData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Invalid or Expired Token</AlertTitle>
          <AlertDescription>
            This emergency access link is no longer valid. For patient privacy, these links expire after 24 hours.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const isExpired = new Date(tokenData.expires_at) < new Date();
  if (isExpired) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Link Expired</AlertTitle>
          <AlertDescription>
            This emergency access link has expired.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const userId = tokenData.user_id;

  // 2. Fetch User Profile
  const { data: userProfile } = await supabaseAdmin
    .from('users')
    .select('full_name, avatar_url')
    .eq('id', userId)
    .single();

  // 3. Fetch Patient Profile (Medical Info)
  const { data: patientProfile } = await supabaseAdmin
    .from('patient_profiles')
    .select('blood_group, allergies, chronic_conditions, emergency_contacts')
    .eq('user_id', userId)
    .single();

  if (!patientProfile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Alert className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No Medical Profile Found</AlertTitle>
          <AlertDescription>
            The patient does not have a medical profile set up.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const emergencyContacts = patientProfile.emergency_contacts as any[] || [];

  return (
    <div className="min-h-screen bg-red-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        
        <div className="bg-red-600 text-white rounded-lg p-6 shadow-lg flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold uppercase tracking-wider flex items-center gap-2">
              <AlertCircle className="h-8 w-8" />
              Emergency Medical Record
            </h1>
            <p className="mt-2 opacity-90 text-sm">
              CONFIDENTIAL: Authorized First Responder Access Only
            </p>
          </div>
        </div>

        <Card className="border-red-200 shadow-md">
          <CardHeader className="bg-white border-b border-red-100">
            <CardTitle className="text-2xl text-slate-800">
              {userProfile?.full_name || 'Unknown Patient'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Vitals & Basics */}
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Activity className="h-5 w-5 text-red-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-500">Blood Group</p>
                  <p className="text-xl font-bold text-slate-900">{patientProfile.blood_group || 'Unknown'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 text-red-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-500">Allergies</p>
                  {patientProfile.allergies && patientProfile.allergies.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {patientProfile.allergies.map((allergy: string, idx: number) => (
                        <Badge key={idx} variant="destructive" className="bg-red-100 text-red-800 hover:bg-red-200">
                          {allergy}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-700">No known allergies</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Activity className="h-5 w-5 text-red-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-500">Chronic Conditions</p>
                  {patientProfile.chronic_conditions && patientProfile.chronic_conditions.length > 0 ? (
                    <ul className="list-disc list-inside mt-1 text-slate-700">
                      {patientProfile.chronic_conditions.map((condition: string, idx: number) => (
                        <li key={idx}>{condition}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-700">None reported</p>
                  )}
                </div>
              </div>
            </div>

            {/* Emergency Contacts */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Phone className="h-5 w-5 text-slate-500" />
                Emergency Contacts
              </h3>
              {emergencyContacts.length > 0 ? (
                <div className="space-y-3">
                  {emergencyContacts.map((contact, idx) => (
                    <div key={idx} className="bg-slate-50 p-3 rounded-md border border-slate-100">
                      <p className="font-medium text-slate-900">{contact.name}</p>
                      <p className="text-sm text-slate-500 capitalize">{contact.relation}</p>
                      <a href={`tel:${contact.phone}`} className="mt-2 inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium">
                        <Phone className="h-4 w-4" />
                        {contact.phone}
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 italic">No emergency contacts listed.</p>
              )}
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}
