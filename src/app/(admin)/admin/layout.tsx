import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Admin Portal | HealthyFamily',
  description: 'Internal administration portal',
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Check if the user is an admin
  // Since RLS blocks reading others, and we are just reading our own row:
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Admin Navbar */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg text-primary">
            <ShieldCheck className="w-5 h-5" />
            HealthyFamily Admin
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/admin">
              <Button variant="ghost" size="sm">Provider Queue</Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm">Exit to App</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8 max-w-5xl">
        {children}
      </main>
    </div>
  );
}
