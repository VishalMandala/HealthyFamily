import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AdminSidebar } from '@/components/layout/admin-sidebar';
import { Header } from '@/components/layout/header';
import { BottomNav } from '@/components/layout/bottom-nav';
import { SupabaseSyncProvider } from '@/components/SupabaseSyncProvider';
import { cn } from '@/lib/utils';
import { AdminLayoutClient } from './AdminLayoutClient';

export const metadata = {
  title: 'Admin Portal | HealthyFamily',
  description: 'Internal administration portal',
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Check if the user is an admin
  const { data: userData } = await supabase
    .from('users')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (!userData?.is_admin) {
    // Not an admin, redirect to home
    redirect('/');
  }

  return (
    <SupabaseSyncProvider>
      <div className="min-h-screen bg-background">
        <AdminSidebar />
        <AdminLayoutClient>
          <Header />
          <main className="px-6 py-8 lg:px-10 lg:py-10 pb-28 lg:pb-10 max-w-[1400px]">
            {children}
          </main>
        </AdminLayoutClient>
        <BottomNav />
      </div>
    </SupabaseSyncProvider>
  );
}
