'use client';

import { PharmacySidebar } from '@/components/layout/pharmacy-sidebar';
import { DoctorHeader as PharmacyHeader } from '@/components/layout/doctor-header'; // We can reuse the header for now
import { useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { SupabaseSyncProvider } from '@/components/SupabaseSyncProvider';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function PharmacyDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sidebarCollapsed } = useUIStore();
  const supabase = createClient();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAccess() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        window.location.href = '/login';
        return;
      }

      // Check if user is in pharmacy_staff
      const { data: staffData } = await supabase
        .from('pharmacy_staff')
        .select('id')
        .eq('user_id', userData.user.id)
        .single();
        
      if (staffData) {
        setHasAccess(true);
      } else {
        setHasAccess(false);
      }
      setLoading(false);
    }
    checkAccess();
  }, [supabase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (hasAccess === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full border-border shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center bg-destructive/10 mb-2">
              <ShieldAlert className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-2xl">Access Denied</CardTitle>
            <CardDescription>
              You do not have permission to access the Pharmacy Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <Button 
              variant="outline" 
              className="w-full mt-4"
              onClick={async () => {
                window.location.href = '/dashboard';
              }}
            >
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <SupabaseSyncProvider>
      <div className="min-h-screen bg-background">
        <PharmacySidebar />
        <div
          className={cn(
            'transition-all duration-300 ease-in-out',
            sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]'
          )}
        >
          <PharmacyHeader />
          <main className="px-6 py-8 lg:px-10 lg:py-10 max-w-[1400px] mx-auto">
            {children}
          </main>
        </div>
      </div>
    </SupabaseSyncProvider>
  );
}
