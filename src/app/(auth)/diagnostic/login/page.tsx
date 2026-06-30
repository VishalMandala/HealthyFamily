'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Microscope } from 'lucide-react';
import { RoleSelector } from '@/components/auth/role-selector';

export default function DiagnosticLoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      alert(error.message);
    } else {
      router.push('/diagnostic-dashboard');
      router.refresh();
    }
  };

  return (
    <Card className="card-healthcare shadow-xl max-w-md mx-auto mt-12 border-border/50">
      <CardHeader className="space-y-1 text-center pb-8">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-4 shadow-sm border border-primary/10">
          <Microscope className="w-8 h-8 text-primary" />
        </div>
        <CardTitle className="text-2xl">Diagnostic Center Login</CardTitle>
        <CardDescription>
          Access the HealthyFamily Diagnostic Dashboard
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RoleSelector currentRole="Diagnostic" />
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium leading-none">Email</label>
            <Input
              type="email"
              placeholder="lab@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required disabled={loading}
              className="h-11"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium leading-none">Password</label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required disabled={loading}
              className="h-11"
            />
          </div>
          
          <Button type="submit" className="w-full h-11 text-base font-medium mt-2" disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : 'Sign In'}
          </Button>
        </form>

        <div className="text-center text-sm mt-6">
          Not registered as a diagnostic center yet?{' '}
          <Link href="/diagnostic/register" className="text-primary font-medium hover:underline">
            Apply for an account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
