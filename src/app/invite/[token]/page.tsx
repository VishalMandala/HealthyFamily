'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Users } from 'lucide-react';
import { useAuthStore } from '@/lib/store';

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;
  const { user } = useAuthStore();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<any>(null);

  useEffect(() => {
    async function checkInvite() {
      if (!token) return;
      const supabase = createClient();
      const { data, error } = await supabase
        .from('family_invites')
        .select('*, families(name)')
        .eq('token', token)
        .eq('status', 'pending')
        .single();
        
      if (error || !data) {
        setError("This invite link is invalid or has expired.");
      } else {
        setInvite(data);
      }
      setLoading(false);
    }
    
    checkInvite();
  }, [token]);

  const handleAccept = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setLoading(true);
    const supabase = createClient();
    
    // 1. Check if user is already a member
    const { data: memberData } = await supabase
      .from('family_members')
      .select('*')
      .eq('family_id', invite.family_id)
      .eq('user_id', user.id)
      .single();
      
    if (!memberData) {
      // 2. Insert into family_members
      const { error: insertError } = await supabase.from('family_members').insert({
        family_id: invite.family_id,
        user_id: user.id,
        role: invite.role
      });
      if (insertError) {
        setError(insertError.message);
        setLoading(false);
        return;
      }
    }
    
    // 3. Mark invite as accepted
    await supabase.from('family_invites').update({ status: 'accepted' }).eq('id', invite.id);
    
    // 4. Redirect
    router.push('/dashboard');
    router.refresh();
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md border-border shadow-lg">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Family Invitation</CardTitle>
          <CardDescription>
            {error ? 'Oops! Something went wrong.' : `You've been invited to join ${invite?.families?.name}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="text-center space-y-4">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" className="w-full" onClick={() => router.push('/login')}>
                Go to Home
              </Button>
            </div>
          ) : (
            <div className="text-center space-y-6">
              <p className="text-muted-foreground text-sm">
                If you accept this invitation, you will be able to view and manage health records for this family.
              </p>
              {!user ? (
                <div className="space-y-3">
                  <p className="text-sm font-medium">You need an account to join.</p>
                  <Button className="w-full" onClick={() => router.push('/login')}>
                    Sign up or Log in
                  </Button>
                </div>
              ) : (
                <Button className="w-full" onClick={handleAccept} disabled={loading}>
                  Accept Invitation
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
