'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFamilyStore, useProfileStore } from '@/lib/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, UserPlus, Shield, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function OnboardingPage() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    
    setIsLoading(true);
    setError('');
    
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
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueAsIndividual = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) throw new Error("Not authenticated");

      // Auto-provision Personal Space
      const newInviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const { data: newFamily, error: familyError } = await supabase.from('families').insert({
        name: 'Personal Space',
        description: 'Your private health workspace',
        invite_code: newInviteCode
      }).select().single();
      
      if (familyError || !newFamily) throw new Error("Failed to create Personal Space");
      
      await supabase.from('family_members').insert({
        family_id: newFamily.id,
        user_id: userData.user.id,
        role: 'owner',
        status: 'active'
      });

      // Reload stores
      await useFamilyStore.getState().initialize();
      await useProfileStore.getState().initialize();
      
      router.push('/');
    } catch (err: any) {
      setError("Failed to create personal space. Please try again.");
      setIsLoading(false);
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

      <div className="grid md:grid-cols-2 gap-8 w-full">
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
              {error && <p className="text-sm text-destructive font-medium">{error}</p>}
              {successMsg && <p className="text-sm text-green-600 font-medium">{successMsg}</p>}
              <Button type="submit" className="w-full" disabled={isLoading || inviteCode.length < 5}>
                {isLoading ? 'Sending Request...' : 'Request to Join'}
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
          </CardContent>
          <CardFooter>
            <Button variant="secondary" className="w-full group" onClick={handleContinueAsIndividual} disabled={isLoading}>
              Skip for now
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
