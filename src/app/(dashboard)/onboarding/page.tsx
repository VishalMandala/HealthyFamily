'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFamilyStore, useProfileStore } from '@/lib/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Users, UserPlus, Shield, ArrowRight, Home, Activity, CheckCircle2, ChevronRight, Apple, Watch, Stethoscope } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';

export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const totalSteps = 3;

  // Step 1 State
  const [inviteCode, setInviteCode] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [isLoadingJoin, setIsLoadingJoin] = useState(false);
  const [isLoadingCreate, setIsLoadingCreate] = useState(false);
  const [isLoadingIndividual, setIsLoadingIndividual] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [createError, setCreateError] = useState('');
  const [individualError, setIndividualError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Step 2 State
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [bloodType, setBloodType] = useState('');
  const [allergies, setAllergies] = useState('');
  const [chronicConditions, setChronicConditions] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  // Load existing family if any
  useEffect(() => {
    const family = useFamilyStore.getState().family;
    if (family) {
      setStep(2); // Skip family step if already joined
    }
  }, []);

  const handleNextStep = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      window.location.href = '/dashboard';
    }
  };

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    
    setIsLoadingJoin(true);
    setJoinError('');
    
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not authenticated");

      const res = await fetch('/api/family/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inviteCode: inviteCode.trim(),
          userId: userData.user.id,
          userEmail: userData.user.email
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to join family');

      setSuccessMsg(`Successfully requested to join ${data.familyName}! Moving to next step...`);
      setTimeout(handleNextStep, 1500);
    } catch (err: any) {
      setJoinError(err.message);
    } finally {
      setIsLoadingJoin(false);
    }
  };

  const handleCreateFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyName.trim()) return;
    
    setIsLoadingCreate(true);
    setCreateError('');
    
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not authenticated");

      const res = await fetch('/api/family/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyName: familyName.trim(), userId: userData.user.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create family');

      // Hydrate Zustand store manually to avoid full reload
      await useFamilyStore.getState().initialize();
      handleNextStep();
    } catch (err: any) {
      setCreateError(err.message);
    } finally {
      setIsLoadingCreate(false);
    }
  };

  const handleContinueAsIndividual = async () => {
    setIsLoadingIndividual(true);
    setIndividualError('');
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not authenticated");

      const res = await fetch('/api/family/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyName: 'Personal Space', userId: userData.user.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create personal space');

      await useFamilyStore.getState().initialize();
      handleNextStep();
    } catch (err: any) {
      setIndividualError("Failed to create personal space. Please try again.");
    } finally {
      setIsLoadingIndividual(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingProfile(true);

    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const selectedProfileId = useProfileStore.getState().selectedProfileId;
      const profile = useProfileStore.getState().profiles.find(p => p.id === selectedProfileId);
      if (profile) {
        // Parse arrays from comma separated strings
        const allergiesArray = allergies ? allergies.split(',').map(s => s.trim()) : [];
        const conditionsArray = chronicConditions ? chronicConditions.split(',').map(s => s.trim()) : [];

        await supabase.from('patient_profiles').update({
          blood_type: bloodType,
          allergies: allergiesArray,
          chronic_conditions: conditionsArray
        }).eq('id', profile.id);

        // Optional: save height and weight into a vitals/metrics table if implemented
      }
      
      handleNextStep();
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const renderStepper = () => (
    <div className="mb-12 max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between">
        {['Workspace Setup', 'Health Profile', 'Connect Devices'].map((label, index) => {
          const stepNum = index + 1;
          const isActive = step === stepNum;
          const isCompleted = step > stepNum;
          
          return (
            <div key={stepNum} className="flex flex-col items-center relative w-1/3">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm z-10 transition-colors duration-300 ${
                  isActive ? 'bg-indigo-600 text-white ring-4 ring-indigo-100 dark:ring-indigo-900/50' :
                  isCompleted ? 'bg-green-500 text-white' :
                  'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
                }`}
              >
                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : stepNum}
              </div>
              <div className={`text-xs mt-3 font-medium transition-colors ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'}`}>
                {label}
              </div>
              
              {/* Connector Line */}
              {stepNum < totalSteps && (
                <div className={`absolute top-5 left-[50%] w-full h-[2px] -z-10 ${isCompleted ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-800'}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex flex-col pt-12 pb-24 px-4 sm:px-6">
      
      {renderStepper()}

      <div className="flex-1 max-w-6xl w-full mx-auto flex flex-col">
        <AnimatePresence mode="wait">
          
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1 flex flex-col"
            >
              <div className="text-center mb-10">
                <h1 className="text-4xl font-bold tracking-tight mb-4 text-foreground">Welcome to HealthyFamily</h1>
                <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                  Let's set up your secure health workspace. You can join your family, create a new family group, or use it just for yourself.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-8 w-full">
                {/* Create Family Card */}
                <Card className="border-2 border-border/50 shadow-sm relative overflow-hidden flex flex-col bg-white dark:bg-slate-900">
                  <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                    <Home className="w-32 h-32" />
                  </div>
                  <CardHeader>
                    <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center mb-4">
                      <Home className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <CardTitle>Create a Family</CardTitle>
                    <CardDescription>
                      Start a new secure workspace for your family. You will be the Admin and can invite others.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <form onSubmit={handleCreateFamily} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="familyName">Family Name</Label>
                        <Input 
                          id="familyName" 
                          placeholder="e.g. The Sharma Family" 
                          value={familyName}
                          onChange={(e) => setFamilyName(e.target.value)}
                        />
                      </div>
                      {createError && <p className="text-sm text-destructive font-medium">{createError}</p>}
                      <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white" disabled={isLoadingCreate || familyName.length < 2}>
                        {isLoadingCreate ? 'Creating...' : 'Create Family'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Join Family Card */}
                <Card className="border-2 border-border/50 shadow-sm relative overflow-hidden flex flex-col bg-white dark:bg-slate-900">
                  <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                    <Users className="w-32 h-32" />
                  </div>
                  <CardHeader>
                    <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center mb-4">
                      <UserPlus className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <CardTitle>Join a Family</CardTitle>
                    <CardDescription>
                      Enter the 6-character invite code provided by your family admin to request access to their workspace.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <form onSubmit={handleJoinFamily} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="code">Invite Code</Label>
                        <Input 
                          id="code" 
                          placeholder="e.g. A1B2C3" 
                          className="font-mono text-center uppercase text-lg tracking-widest"
                          value={inviteCode}
                          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                          maxLength={6}
                        />
                      </div>
                      {joinError && <p className="text-sm text-destructive font-medium">{joinError}</p>}
                      {successMsg && <p className="text-sm text-green-600 font-medium">{successMsg}</p>}
                      <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white" disabled={isLoadingJoin || inviteCode.length < 5}>
                        {isLoadingJoin ? 'Sending Request...' : 'Request to Join'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Continue as Individual */}
                <Card className="border-2 border-border/50 shadow-sm relative overflow-hidden flex flex-col bg-white dark:bg-slate-900">
                  <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                    <Shield className="w-32 h-32" />
                  </div>
                  <CardHeader>
                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                      <Shield className="w-6 h-6 text-slate-600 dark:text-slate-400" />
                    </div>
                    <CardTitle>Continue as Individual</CardTitle>
                    <CardDescription>
                      Create your secure, private Personal Space. You can always invite family members later.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-center">
                    <ul className="space-y-3 mb-8">
                      <li className="flex items-center text-sm text-muted-foreground">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-400 mr-3" />
                        Private, end-to-end encrypted health vault
                      </li>
                      <li className="flex items-center text-sm text-muted-foreground">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-400 mr-3" />
                        Track fitness, medications, and vitals
                      </li>
                    </ul>
                    {individualError && <p className="text-sm text-destructive font-medium text-center mb-4">{individualError}</p>}
                  </CardContent>
                  <CardFooter>
                    <Button variant="secondary" className="w-full group bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100" onClick={handleContinueAsIndividual} disabled={isLoadingIndividual}>
                      Skip for now
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-2xl mx-auto w-full"
            >
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Stethoscope className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-foreground mb-3">Basic Health Profile</h2>
                <p className="text-muted-foreground">
                  Help us personalize your HealthyFamily experience by providing some basic health information. You can always update this later.
                </p>
              </div>

              <Card className="bg-white dark:bg-slate-900 shadow-sm border-2 border-border/50">
                <CardContent className="pt-8">
                  <form onSubmit={handleSaveProfile} className="space-y-6">
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="height">Height (cm)</Label>
                        <Input 
                          id="height" 
                          placeholder="e.g. 175"
                          value={height}
                          onChange={(e) => setHeight(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="weight">Weight (kg)</Label>
                        <Input 
                          id="weight" 
                          placeholder="e.g. 70"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bloodType">Blood Type</Label>
                      <select 
                        id="bloodType"
                        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={bloodType}
                        onChange={(e) => setBloodType(e.target.value)}
                      >
                        <option value="">Select Blood Type</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="allergies">Allergies</Label>
                      <Textarea 
                        id="allergies" 
                        placeholder="e.g. Penicillin, Peanuts (Comma separated)"
                        value={allergies}
                        onChange={(e) => setAllergies(e.target.value)}
                        className="resize-none h-20"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="conditions">Chronic Conditions</Label>
                      <Textarea 
                        id="conditions" 
                        placeholder="e.g. Asthma, Hypertension (Comma separated)"
                        value={chronicConditions}
                        onChange={(e) => setChronicConditions(e.target.value)}
                        className="resize-none h-20"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                      <Button type="button" variant="ghost" onClick={handleNextStep}>
                        Skip
                      </Button>
                      <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={isLoadingProfile}>
                        {isLoadingProfile ? 'Saving...' : 'Save & Continue'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-3xl mx-auto w-full"
            >
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Activity className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-foreground mb-3">Connect Wearables</h2>
                <p className="text-muted-foreground">
                  Sync your fitness trackers to automatically log your steps, heart rate, and sleep data into HealthyFamily.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 mb-8">
                <Card className="hover:border-blue-500/50 transition-colors cursor-pointer bg-white dark:bg-slate-900 shadow-sm border-2 border-border/50">
                  <CardContent className="p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center text-white">
                        <Apple className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">Apple Health</h3>
                        <p className="text-sm text-gray-500">iOS only</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">Connect</Button>
                  </CardContent>
                </Card>

                <Card className="hover:border-teal-500/50 transition-colors cursor-pointer bg-white dark:bg-slate-900 shadow-sm border-2 border-border/50">
                  <CardContent className="p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-teal-500 rounded-xl flex items-center justify-center text-white">
                        <Watch className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">Fitbit API</h3>
                        <p className="text-sm text-gray-500">Cross-platform</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">Connect</Button>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-center">
                <Button size="lg" className="px-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-lg h-14 shadow-lg shadow-indigo-500/30" onClick={handleNextStep}>
                  Go to Dashboard <ChevronRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
