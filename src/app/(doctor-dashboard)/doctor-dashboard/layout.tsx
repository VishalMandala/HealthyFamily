'use client';

import { DoctorSidebar } from '@/components/layout/doctor-sidebar';
import { DoctorHeader } from '@/components/layout/doctor-header';
import { useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { SupabaseSyncProvider } from '@/components/SupabaseSyncProvider';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function DoctorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sidebarCollapsed } = useUIStore();
  const supabase = createClient();
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkVerification() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        window.location.href = '/doctor/login';
        return;
      }

      const { data: docData } = await supabase
        .from('doctors')
        .select('verification_status')
        .eq('auth_user_id', userData.user.id)
        .single();
        
      if (docData) {
        setStatus(docData.verification_status);
      }
      setLoading(false);
    }
    checkVerification();
  }, [supabase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (status === 'pending' || status === 'rejected') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full border-border shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center bg-yellow-500/10 mb-2">
              <ShieldAlert className="w-8 h-8 text-yellow-600" />
            </div>
            <CardTitle className="text-2xl">Verification Pending</CardTitle>
            <CardDescription>
              Your provider account is currently under review.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              For security and compliance, our team must verify your medical license and credentials before you can access patient records and the HealthyFamily platform.
            </p>
            <div className="bg-muted p-4 rounded-xl text-sm font-medium">
              We will notify you via email once approved.
            </div>
            <Button 
              variant="outline" 
              className="w-full mt-4"
              onClick={async () => {
                await supabase.auth.signOut();
                window.location.href = '/';
              }}
            >
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <SupabaseSyncProvider>
      <div className="min-h-screen bg-background">
        <DoctorSidebar />
        <div
          className={cn(
            'transition-all duration-300 ease-in-out',
            sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]'
          )}
        >
          <DoctorHeader />
          <main className="px-6 py-8 lg:px-10 lg:py-10 max-w-[1400px] mx-auto">
            {children}
          </main>
        </div>
      </div>
    </SupabaseSyncProvider>
  );
}
