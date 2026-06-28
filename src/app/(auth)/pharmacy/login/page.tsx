'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Pill } from 'lucide-react';

export default function PharmacyLoginPage() {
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
      router.push('/pharmacy-dashboard');
      router.refresh();
    }
  };

  return (
    <Card className="card-healthcare shadow-xl max-w-md mx-auto mt-12 border-border/50">
      <CardHeader className="space-y-1 text-center pb-8">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-emerald-600/20 to-emerald-600/5 rounded-full flex items-center justify-center mb-4 shadow-sm border border-emerald-600/10">
          <Pill className="w-8 h-8 text-emerald-600" />
        </div>
        <CardTitle className="text-2xl">Pharmacy Portal</CardTitle>
        <CardDescription>
          Sign in to manage incoming prescriptions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Email</label>
            <Input
              type="email"
              placeholder="pharmacy@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required disabled={loading}
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Password</label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required disabled={loading}
              className="h-11"
            />
          </div>
          
          <Button type="submit" className="w-full h-11 text-base font-medium mt-2 bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : 'Sign In'}
          </Button>
        </form>

        <div className="text-center text-sm mt-6">
          Not registered as a partner yet?{' '}
          <Link href="/pharmacy/register" className="text-emerald-600 font-medium hover:underline">
            Apply for Pharmacy Account
          </Link>
        </div>

        <div className="text-center text-sm mt-2">
          <Link href="/login" className="text-muted-foreground font-medium hover:underline">
            ← Back to Patient Login
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
