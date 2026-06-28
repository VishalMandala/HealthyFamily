'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Sun, Moon, ChevronDown, Bell } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useUIStore, useAuthStore } from '@/lib/store';
import { PushNotificationManager } from '@/components/ui/push-notification-manager';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function getPageTitle(pathname: string): string {
  const titles: Record<string, string> = {
    '/doctor-dashboard': 'Dashboard',
    '/doctor-dashboard/appointments': 'Appointments',
    '/doctor-dashboard/patients': 'Patients',
    '/doctor-dashboard/hospitals': 'Hospitals',
    '/doctor-dashboard/settings': 'Settings',
    '/doctor-dashboard/telemedicine': 'Telemedicine',
  };
  return titles[pathname] || 'Doctor Portal';
}

export function DoctorHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { setMobileSidebarOpen } = useUIStore();
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleLogout = async () => {
    await logout();
    window.location.href = '/doctor/login';
  };

  const pageTitle = getPageTitle(pathname);

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'DR';

  if (!mounted) {
    return (
      <header className="sticky top-0 z-30 h-16 border-b border-border bg-background">
        <div className="flex items-center justify-between h-full px-6 lg:px-10" />
      </header>
    );
  }

  // Mock notifications for Phase 2
  const notifications = [
    { id: 1, title: 'New Patient Request', desc: 'John Doe requested to connect.', time: '10 min ago', unread: true },
    { id: 2, title: 'Upcoming Consultation', desc: 'Video call with Jane Smith in 15 mins.', time: 'Just now', unread: true },
  ];
  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="flex items-center justify-between h-full px-6 lg:px-10">
        {/* Left: Mobile menu + title */}
        <div className="flex items-center gap-4">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors touch-target"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5 text-muted-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground tracking-tight">{pageTitle}</h1>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          <div className="hidden md:block mr-2">
            <PushNotificationManager />
          </div>
          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger className="relative p-2.5 rounded-lg hover:bg-muted transition-colors touch-target">
              <Bell className="w-[18px] h-[18px] text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-background" />
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-muted/20">
                <span className="font-semibold text-sm">Notifications</span>
                <span className="text-xs text-primary cursor-pointer hover:underline">Mark all read</span>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map(n => (
                    <div key={n.id} className={`px-4 py-3 border-b border-border/50 hover:bg-muted/30 cursor-pointer transition-colors ${n.unread ? 'bg-primary/5' : ''}`}>
                      <div className="flex justify-between items-start mb-1">
                        <span className={`text-sm ${n.unread ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{n.title}</span>
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">{n.time}</span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{n.desc}</p>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No new notifications
                  </div>
                )}
              </div>
              <div className="p-2 border-t border-border/50 bg-muted/20 text-center">
                <button className="text-xs font-medium text-primary hover:underline">View All</button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme toggle */}
          <button
            className="p-2.5 rounded-lg hover:bg-muted transition-colors touch-target"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px] text-muted-foreground" />
            ) : (
              <Moon className="w-[18px] h-[18px] text-muted-foreground" />
            )}
          </button>

          {/* Divider */}
          <div className="w-px h-6 bg-border mx-1.5 hidden md:block" />

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-muted transition-colors touch-target">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden md:block text-sm font-semibold text-foreground">{user?.name || 'Doctor'}</span>
              <ChevronDown className="hidden md:block w-3.5 h-3.5 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{user?.name || 'Doctor'}</span>
                  <span className="text-xs text-muted-foreground">{user?.email}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/doctor-dashboard/settings')}>Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
