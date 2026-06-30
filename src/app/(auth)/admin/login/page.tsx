'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, ShieldAlert } from 'lucide-react';

export default function AdminLoginPage() {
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
      router.push('/admin');
      router.refresh();
    }
  };

  return (
    <Card className="shadow-xl max-w-md mx-auto mt-20 border-red-500/20 bg-red-50/10">
      <CardHeader className="space-y-1 text-center pb-8">
        <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4 shadow-sm border border-red-200">
          <ShieldAlert className="w-8 h-8 text-red-600" />
        </div>
        <CardTitle className="text-2xl text-red-900">Super Admin Login</CardTitle>
        <CardDescription className="text-red-600/80">
          Restricted Area. Authorized personnel only.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none text-red-900">Admin Email</label>
            <Input
              type="email"
              placeholder="admin@healthyfamily.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required disabled={loading}
              className="h-11 border-red-200 focus-visible:ring-red-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none text-red-900">Passphrase</label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required disabled={loading}
              className="h-11 border-red-200 focus-visible:ring-red-500"
            />
          </div>
          
          <Button type="submit" className="w-full h-11 text-base font-medium mt-4 bg-red-600 hover:bg-red-700 text-white" disabled={loading}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Authenticating...</> : 'Authenticate'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
