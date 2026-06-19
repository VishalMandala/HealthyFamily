'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Stethoscope } from 'lucide-react';

export default function DoctorLoginPage() {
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
      router.push('/doctor-dashboard');
      router.refresh();
    }
  };

  return (
    <Card className="border-border shadow-lg max-w-md mx-auto mt-12">
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
          <Stethoscope className="w-6 h-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Provider Login</CardTitle>
        <CardDescription>
          Access the HealthyFamily Doctor Dashboard
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Email</label>
            <Input
              type="email"
              placeholder="doctor@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required disabled={loading}
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Password</label>
            <Input
              type="password"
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
          Not registered as a provider yet?{' '}
          <Link href="/doctor/register" className="text-primary font-medium hover:underline">
            Apply for an account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
