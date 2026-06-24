'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFamilyStore, useProfileStore } from '@/lib/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, UserPlus, Shield, ArrowRight, Home } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function OnboardingPage() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [isLoadingJoin, setIsLoadingJoin] = useState(false);
  const [isLoadingCreate, setIsLoadingCreate] = useState(false);
  const [isLoadingIndividual, setIsLoadingIndividual] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [createError, setCreateError] = useState('');
  const [individualError, setIndividualError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    
    setIsLoadingJoin(true);
    setJoinError('');
    
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) {
        throw new Error("Not authenticated");
      }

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

      if (!res.ok) {
        throw new Error(data.error || 'Failed to join family');
      }

      setSuccessMsg(`Successfully requested to join ${data.familyName}! An Admin must approve your request.`);
      setInviteCode('');
      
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

      // Use hard reload to bypass Zustand cache and hydrate the fresh family state
      window.location.href = '/';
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

      // Use hard reload to bypass Zustand cache and hydrate the fresh family state
      window.location.href = '/';
    } catch (err: any) {
      console.error('Individual Onboarding Error:', err);
      setIndividualError("Failed to create personal space. Please try again.");
    } finally {
      setIsLoadingIndividual(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[70vh]">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold tracking-tight mb-4 text-foreground">Welcome to HealthyFamily</h1>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          Manage your health data securely. Join an existing family workspace or continue as an individual to manage your own personal space.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 w-full max-w-6xl px-4">
        {/* Create Family Card */}
        <Card className="border-2 border-border/50 shadow-sm relative overflow-hidden flex flex-col">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Home className="w-32 h-32" />
          </div>
          <CardHeader>
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
              <Home className="w-6 h-6 text-primary" />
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
              <Button type="submit" className="w-full" disabled={isLoadingCreate || familyName.length < 2}>
                {isLoadingCreate ? 'Creating...' : 'Create Family'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Join Family Card */}
        <Card className="border-2 border-border/50 shadow-sm relative overflow-hidden flex flex-col">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Users className="w-32 h-32" />
          </div>
          <CardHeader>
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
              <UserPlus className="w-6 h-6 text-primary" />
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
              <Button type="submit" className="w-full" disabled={isLoadingJoin || inviteCode.length < 5}>
                {isLoadingJoin ? 'Sending Request...' : 'Request to Join'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Continue as Individual */}
        <Card className="border-2 border-border/50 shadow-sm relative overflow-hidden flex flex-col">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Shield className="w-32 h-32" />
          </div>
          <CardHeader>
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <CardTitle>Continue as Individual</CardTitle>
            <CardDescription>
              Create your secure, private Personal Space. You can always invite family members later or share your data securely.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            <ul className="space-y-3 mb-8">
              <li className="flex items-center text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/50 mr-3" />
                Private, end-to-end encrypted health vault
              </li>
              <li className="flex items-center text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/50 mr-3" />
                Track fitness, medications, and vitals
              </li>
              <li className="flex items-center text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/50 mr-3" />
                "Share to Family" toggles available later
              </li>
            </ul>
            {individualError && <p className="text-sm text-destructive font-medium text-center mb-4">{individualError}</p>}
          </CardContent>
          <CardFooter>
            <Button variant="secondary" className="w-full group" onClick={handleContinueAsIndividual} disabled={isLoadingIndividual}>
              Skip for now
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
