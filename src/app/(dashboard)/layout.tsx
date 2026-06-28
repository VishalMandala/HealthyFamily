'use client';

import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { BottomNav } from '@/components/layout/bottom-nav';
import { useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { SupabaseSyncProvider } from '@/components/SupabaseSyncProvider';
import { BadgeCelebration } from '@/components/dashboard/BadgeCelebration';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sidebarCollapsed } = useUIStore();

  return (
    <SupabaseSyncProvider>
      <div className="min-h-screen bg-background">
        <Sidebar />
        <div
          className={cn(
            'transition-all duration-300 ease-in-out',
            sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]'
          )}
        >
          <Header />
          <main className="px-6 py-8 lg:px-10 lg:py-10 pb-32 lg:pb-10 max-w-[1400px]">
            {children}
          </main>
        </div>
        <BottomNav />
        <BadgeCelebration />
      </div>
    </SupabaseSyncProvider>
  );
}
