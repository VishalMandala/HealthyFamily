'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useProfileStore, useMedicationStore, useAppointmentStore, useFamilyStore } from '@/lib/store';
import { 
  ArrowLeft, HeartPulse, Pill, Calendar, 
  FileText, ShieldAlert, Activity, Bot, Share2, 
  Settings, Download, Plus, AlertCircle, Clock 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { differenceInYears } from 'date-fns';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { Loader2 } from 'lucide-react';
import { AbhaDigitalCard } from '@/components/profiles/AbhaDigitalCard';
import { AbhaOnboardingCarousel } from '@/components/profiles/AbhaOnboardingCarousel';
import { HealthyFamilyIDCard } from '@/components/profiles/HealthyFamilyIDCard';
import { formatProfileName } from '@/lib/utils';

export default function ProfileDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  
  const { profiles } = useProfileStore();
  const { getMedicationsForProfile, getLogsForProfileAndDate, logMedication } = useMedicationStore();
  const { getAppointmentsForProfile } = useAppointmentStore();
  const { addMedication } = useMedicationStore();
  
  const [mounted, setMounted] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  
  // AI Upload State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');
  
  // ABHA State
  const [abhaNumber, setAbhaNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [abhaStep, setAbhaStep] = useState<'initial' | 'otp' | 'success'>('initial');
  const [isLinking, setIsLinking] = useState(false);
  const [showAbhaInput, setShowAbhaInput] = useState(false);
  
  useEffect(() => { setMounted(true); }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setIsAnalyzing(true);
    setAiError('');

    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch('/api/analyze-prescription', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      if (data.medications && data.medications.length > 0) {
        // Automatically add them (in a real app, we'd show a review screen first)
        for (const med of data.medications) {
          await addMedication({
            id: crypto.randomUUID(),
            profileId: profile.id,
            name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            timesOfDay: med.timesOfDay || ['morning'],
            active: true,
            startDate: new Date().toISOString().split('T')[0],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
        alert(`Successfully added ${data.medications.length} medications!`);
      } else {
        alert('No medications found in the image.');
      }
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  const profile = profiles.find(p => p.id === id);
  
  const handleSendOtp = async () => {
    setIsLinking(true);
    try {
      const res = await fetch('/api/abha/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ abha_number: abhaNumber })
      });
      if (!res.ok) throw new Error('Failed to send OTP');
      setAbhaStep('otp');
    } catch (e) {
      alert('Error sending OTP');
    } finally {
      setIsLinking(false);
    }
  };

  const handleVerifyOtp = async () => {
    setIsLinking(true);
    try {
      const res = await fetch('/api/abha/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp, profileId: profile?.id, abhaNumber })
      });
      if (!res.ok) throw new Error('Failed to verify OTP');
      setAbhaStep('success');
      // Hard refresh to reload profile from DB
      window.location.reload();
    } catch (e) {
      alert('Error verifying OTP');
    } finally {
      setIsLinking(false);
    }
  };
  
  if (!mounted) return null;
  
  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh]">
        <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold">Profile not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/profiles')}>
          Back to Profiles
        </Button>
      </div>
    );
  }

  const age = differenceInYears(new Date(), new Date(profile.dateOfBirth));
  
  const today = new Date().toISOString().split('T')[0];
  const meds = getMedicationsForProfile(profile.id);
  const todayLogs = getLogsForProfileAndDate(profile.id, today);
  const apts = getAppointmentsForProfile(profile.id).filter(a => a.status === 'upcoming');

  const pendingMedsCount = meds.length - todayLogs.filter(l => l.status === 'taken' || l.status === 'skipped').length;
  const takenMedsCount = todayLogs.filter(l => l.status === 'taken').length;

  const handleExport = () => {
    try {
      import('jspdf').then(({ default: jsPDF }) => {
        import('jspdf-autotable').then(({ default: autoTable }) => {
          const doc = new jsPDF();
          const pName = formatProfileName(profile);

          // Header
          doc.setFontSize(20);
          doc.setTextColor(41, 128, 185); // Blue
          doc.text('HealthyFamily Medical Summary', 14, 22);
          
          doc.setFontSize(10);
          doc.setTextColor(100);
          doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
          doc.text('Confidential Document', 160, 30);

          // Patient Demographics
          doc.setDrawColor(200);
          doc.line(14, 35, 196, 35);
          
          doc.setFontSize(12);
          doc.setTextColor(40);
          doc.text(`Patient Name: ${pName}`, 14, 45);
          doc.text(`Date of Birth: ${profile.dateOfBirth} (${age} yrs)`, 14, 52);
          doc.text(`Gender: ${profile.gender}`, 14, 59);
          doc.text(`Blood Group: ${profile.bloodGroup}`, 120, 45);
          if (profile.phone) doc.text(`Phone: ${profile.phone}`, 120, 52);
          if (profile.abhaNumber) doc.text(`ABHA ID: ${profile.abhaNumber}`, 120, 59);

          // Emergency Info
          doc.setFontSize(14);
          doc.setTextColor(192, 57, 43); // Red
          doc.text('Emergency Information', 14, 75);
          
          doc.setFontSize(10);
          doc.setTextColor(0);
          const allergiesText = profile.allergies && profile.allergies.length > 0 
            ? profile.allergies.map(a => a.name).join(', ') 
            : 'None reported';
          doc.text(`Allergies: ${allergiesText}`, 14, 83);

          const conditionsText = profile.conditions && profile.conditions.length > 0
            ? profile.conditions.map(c => c.name).join(', ')
            : 'None reported';
          doc.text(`Chronic Conditions: ${conditionsText}`, 14, 90);

          let startY = 100;

          // Medications Table
          if (meds.length > 0) {
            doc.setFontSize(14);
            doc.setTextColor(41, 128, 185);
            doc.text('Active Medications', 14, startY);
            
            const tableData = meds.map(m => [
              m.name,
              m.dosage,
              m.frequency,
              m.prescribedBy || 'N/A'
            ]);

            autoTable(doc, {
              startY: startY + 5,
              head: [['Medication', 'Dosage', 'Frequency', 'Prescriber']],
              body: tableData,
              theme: 'striped',
              headStyles: { fillColor: [41, 128, 185] }
            });
            
            startY = (doc as any).lastAutoTable.finalY + 15;
          }

          // Appointments Table
          if (apts.length > 0) {
            doc.setFontSize(14);
            doc.setTextColor(41, 128, 185);
            doc.text('Upcoming Appointments', 14, startY);
            
            const aptData = apts.map(a => [
              a.doctorName || 'Unknown',
              a.type,
              new Date(a.dateTime).toLocaleDateString(),
              new Date(a.dateTime).toLocaleTimeString()
            ]);

            autoTable(doc, {
              startY: startY + 5,
              head: [['Doctor', 'Type', 'Date', 'Time']],
              body: aptData,
              theme: 'striped',
              headStyles: { fillColor: [41, 128, 185] }
            });
          }

          // Footer
          const pageCount = doc.getNumberOfPages();
          for(let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150);
            doc.text(`Page ${i} of ${pageCount}`, 196 / 2, 285, { align: 'center' });
            doc.text('Powered by HealthyFamily OS', 14, 285);
          }

          doc.save(`${pName.replace(/\s+/g, '_')}_Health_Summary.pdf`);
        });
      });
    } catch (e) {
      console.error("Export failed", e);
      alert("Failed to export PDF health data.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto pb-12 space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/40">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/profiles')} className="shrink-0 -ml-2">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{formatProfileName(profile)}</h1>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {age} yrs
              </Badge>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-7 px-3 text-xs ml-2 rounded-full font-medium"
                onClick={() => setIsEditingProfile(true)}
              >
                Edit Profile
              </Button>
            </div>
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
              <span className="capitalize">{profile.gender}</span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span className="text-red-500 font-medium">Blood: {profile.bloodGroup}</span>
              {profile.abhaNumber && (
                <>
                  <span className="w-1 h-1 rounded-full bg-border" />
                  <span className="text-emerald-600 font-medium flex items-center">
                    <ShieldAlert className="w-3 h-3 mr-1" />
                    ABHA Linked
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="hidden sm:flex">
            <Share2 className="w-4 h-4 mr-2" />
            Share Records
          </Button>
          <Button variant="default" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export Health Summary
          </Button>
        </div>
      </div>

      {/* ── Dashboard Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column (Primary Actions & Critical Data) */}
        <div className="md:col-span-8 space-y-6">

          {/* HealthyFamily Digital ID Card */}
          <HealthyFamilyIDCard profile={profile} />
          
          {/* Today's Medicines */}
          <Card className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center text-base">
                  <Pill className="w-4 h-4 mr-2 text-primary" />
                  Today's Medicines
                </CardTitle>
                <CardDescription>{pendingMedsCount} pending, {takenMedsCount} taken</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => router.push('/medications')}>
                <Plus className="w-4 h-4 mr-1" />
                Add Medication
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 mt-4">
                {meds.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active medications.</p>
                ) : (
                  meds.map((m) => {
                    const log = todayLogs.find(l => l.medicationId === m.id);
                    const status = log?.status || 'pending';
                    
                    return (
                      <div key={m.id} className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-muted/20">
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 w-2 h-2 rounded-full ${status === 'taken' ? 'bg-emerald-500' : status === 'skipped' ? 'bg-muted-foreground' : 'bg-amber-500'}`} />
                          <div>
                            <p className="text-sm font-medium flex items-center gap-2">
                              {m.name} {m.dosage}
                              {m.isCritical && <Badge variant="destructive" className="h-4 text-[9px] px-1">Critical</Badge>}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 flex items-center">
                              <Clock className="w-3 h-3 mr-1" /> {m.timesOfDay.join(', ')}
                            </p>
                          </div>
                        </div>
                        {status === 'taken' ? (
                          <Badge variant="secondary" className="bg-emerald-50 text-emerald-600 border-emerald-200">Taken</Badge>
                        ) : status === 'skipped' ? (
                          <Badge variant="outline" className="text-muted-foreground">Skipped</Badge>
                        ) : (
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-7 text-xs px-2"
                              onClick={() => logMedication(m.id, profile.id, 'skipped', today)}
                            >
                              Skip
                            </Button>
                            <Button 
                              variant="default" 
                              size="sm" 
                              className="h-7 text-xs px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={() => logMedication(m.id, profile.id, 'taken', today)}
                            >
                              Log
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* AI Prescription Analyzer */}
          <Card className="border-border/60 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-base text-blue-700 dark:text-blue-400">
                <Bot className="w-4 h-4 mr-2" />
                Analyze New Prescription
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Upload a photo of your prescription. Our AI will automatically extract medications, dosages, and schedules for you to review and add to your daily log.
              </p>
              
              {aiError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-xs text-red-600 font-medium flex items-center">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    {aiError}
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <div className="relative">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    disabled={isAnalyzing}
                  />
                  <Button variant="default" className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isAnalyzing}>
                    {isAnalyzing ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                    ) : (
                      'Upload Photo'
                    )}
                  </Button>
                </div>
                <Button variant="outline" disabled={isAnalyzing} onClick={() => router.push('/medications')}>
                  Type Manually
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Health Trends */}
          <Card className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center text-base">
                <Activity className="w-4 h-4 mr-2 text-primary" />
                Health Trends
              </CardTitle>
              <Button variant="ghost" size="sm" className="h-8 text-xs">View All</Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
                {[
                  { label: 'Blood Pressure', val: '120/80', unit: 'mmHg', trend: 'normal' },
                  { label: 'Heart Rate', val: '72', unit: 'bpm', trend: 'normal' },
                  { label: 'Weight', val: '75', unit: 'kg', trend: 'down' },
                  { label: 'Sleep', val: '7.5', unit: 'hrs', trend: 'up' },
                ].map((stat, i) => (
                  <div key={i} className="p-3 border border-border/40 rounded-lg bg-card">
                    <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-lg font-bold text-foreground">{stat.val}</span>
                      <span className="text-xs text-muted-foreground">{stat.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Right Column (Secondary Info) */}
        <div className="md:col-span-4 space-y-6">
          
          {/* Emergency Card */}
          <Card className="border-red-200 bg-red-50/50 dark:bg-red-950/10 dark:border-red-900/50 relative">
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute top-2 right-2 h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-100"
              onClick={() => setIsEditingProfile(true)}
            >
              Edit
            </Button>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center text-base text-red-600 dark:text-red-400">
                <HeartPulse className="w-4 h-4 mr-2" />
                Emergency Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-red-600/80 dark:text-red-400/80 font-medium uppercase mb-1">Allergies</p>
                {profile.allergies && profile.allergies.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {profile.allergies.map((a: any, i: number) => (
                      <Badge key={i} variant="outline" className="text-[10px] bg-red-100/50 text-red-700 border-red-200">{a.name}</Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-medium">None known</p>
                )}
              </div>
              <div>
                <p className="text-xs text-red-600/80 dark:text-red-400/80 font-medium uppercase mb-1">Chronic Conditions</p>
                {profile.conditions && profile.conditions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {profile.conditions.map((c: any, i: number) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">{c.name}</Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-medium">None</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ABHA Integration Card */}
          <Card className="border-emerald-200 bg-emerald-50/30 dark:bg-emerald-950/10 dark:border-emerald-900/50">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-base text-emerald-700 dark:text-emerald-400">
                <div className="flex items-center">
                  <ShieldAlert className="w-4 h-4 mr-2" />
                  ABHA Linkage
                </div>
                {profile.isAbhaLinked && <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 border-emerald-200">Active</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {profile.isAbhaLinked ? (
                <AbhaDigitalCard profile={profile} abhaNumber={profile.abhaNumber || '14234567890123'} />
              ) : (
                <div className="space-y-3">
                  {abhaStep === 'initial' && !showAbhaInput ? (
                    <AbhaOnboardingCarousel onComplete={() => setShowAbhaInput(true)} />
                  ) : abhaStep === 'initial' && showAbhaInput ? (
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">Link your Ayushman Bharat Health Account to automatically sync hospital records to your Vault.</p>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="14-digit ABHA ID" 
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          value={abhaNumber}
                          onChange={(e) => setAbhaNumber(e.target.value)}
                        />
                        <Button size="sm" onClick={handleSendOtp} disabled={isLinking || abhaNumber.length < 5}>Link</Button>
                      </div>
                    </div>
                  ) : abhaStep === 'otp' ? (
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">Enter the 6-digit OTP sent to your linked mobile number.</p>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="6-digit OTP" 
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                        />
                        <Button size="sm" onClick={handleVerifyOtp} disabled={isLinking || otp.length !== 6}>Verify</Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Appointments */}
          <Card className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center text-base">
                <Calendar className="w-4 h-4 mr-2 text-primary" />
                Upcoming
              </CardTitle>
            </CardHeader>
            <CardContent>
              {apts.length > 0 ? (
                <div className="space-y-3 mt-2">
                  {apts.slice(0, 3).map((a, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex flex-col items-center justify-center w-10 h-10 rounded bg-primary/10 text-primary shrink-0">
                        <span className="text-[10px] font-bold uppercase leading-none">Nov</span>
                        <span className="text-sm font-bold leading-none mt-0.5">14</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.type} • Dr. Smith</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No upcoming appointments.</p>
              )}
            </CardContent>
          </Card>

          {/* Health Vault */}
          <Card className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center text-base">
                <FileText className="w-4 h-4 mr-2 text-primary" />
                Recent Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 mt-2">
                {[
                  { name: 'Blood Test Results.pdf', date: '2 days ago', type: 'Lab' },
                  { name: 'Cardiology Consult.pdf', date: '1 week ago', type: 'Clinical' }
                ].map((d, i) => (
                  <div key={i} className="flex items-center justify-between group cursor-pointer">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="truncate">
                        <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{d.name}</p>
                        <p className="text-[10px] text-muted-foreground">{d.date} • {d.type}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
      
      {isEditingProfile && (
        <ProfileEditor 
          profile={profile} 
          open={isEditingProfile} 
          onClose={() => setIsEditingProfile(false)} 
        />
      )}
    </div>
  );
}
