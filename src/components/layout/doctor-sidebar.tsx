'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, Users, Building, Settings, LayoutDashboard } from 'lucide-react';
import { useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export const DOCTOR_NAV_ITEMS = [
  { name: 'Dashboard', href: '/doctor-dashboard', icon: LayoutDashboard },
  { name: 'Appointments', href: '/doctor-dashboard/appointments', icon: Calendar },
  { name: 'Patients', href: '/doctor-dashboard/patients', icon: Users },
  { name: 'Hospitals', href: '/doctor-dashboard/hospitals', icon: Building },
  { name: 'Settings', href: '/doctor-dashboard/settings', icon: Settings },
];

export function DoctorSidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed } = useUIStore();

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 z-40 h-screen bg-card border-r border-border transition-all duration-300 hidden lg:block',
        sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
      )}
    >
      <div className="flex items-center justify-center h-16 border-b border-border">
        <Link href="/doctor-dashboard" className="flex items-center gap-2 font-bold text-xl text-primary">
          {!sidebarCollapsed && <span>Doctor Portal</span>}
          {sidebarCollapsed && <span>DP</span>}
        </Link>
      </div>

      <nav className="p-3 space-y-2">
        {DOCTOR_NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link key={item.name} href={item.href}>
              <Button
                variant={isActive ? 'secondary' : 'ghost'}
                className={cn(
                  'w-full justify-start',
                  sidebarCollapsed ? 'px-2' : 'px-4',
                  isActive ? 'bg-secondary font-semibold text-foreground' : 'text-muted-foreground'
                )}
              >
                <Icon className={cn('h-5 w-5', !sidebarCollapsed && 'mr-3')} />
                {!sidebarCollapsed && <span>{item.name}</span>}
              </Button>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
