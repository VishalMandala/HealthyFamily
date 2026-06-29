'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  Bell, Menu, Search, Sun, Moon, ChevronDown,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { useUIStore, useNotificationStore, useAuthStore } from '@/lib/store';
import { PushNotificationManager } from '@/components/ui/push-notification-manager';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuGroup,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/lib/store/language-store';

function getPageTitleKey(pathname: string): string | null {
  const titles: Record<string, string> = {
    '/dashboard': 'nav.dashboard',
    '/family': 'nav.profiles',
    '/profiles': 'nav.profiles',
    '/vault': 'nav.vault',
    '/medications': 'nav.medications',
    '/appointments': 'nav.appointments',
    '/prescriptions': 'nav.prescriptions',
    '/vaccinations': 'nav.vaccinations',
    '/intelligence': 'nav.intelligence',
    '/ai-companion': 'nav.ai_companion',
    '/emergency': 'nav.emergency',
    '/settings': 'nav.settings',
    '/doctor-dashboard': 'nav.dashboard',
    '/doctor-dashboard/appointments': 'nav.appointments',
    '/doctor-dashboard/patients': 'nav.profiles',
    '/doctor-dashboard/hospitals': 'nav.admin',
    '/doctor-dashboard/settings': 'nav.settings',
  };
  const adminTitles: Record<string, string> = {
    '/admin': 'nav.admin',
    '/admin/providers': 'nav.my_doctors',
    '/admin/hospitals': 'nav.admin',
    '/admin/users': 'nav.profiles',
    '/admin/settings': 'nav.settings',
    '/admin/broadcasts': 'nav.admin',
    '/admin/support': 'nav.admin',
    '/admin/content': 'nav.admin',
    '/admin/logs': 'nav.admin',
  };
  const allTitles = { ...titles, ...adminTitles };
  return allTitles[pathname] || null;
}

function getPageBreadcrumb(pathname: string): string | null {
  const breadcrumbs: Record<string, string> = {
    '/dashboard': 'Overview',
    '/profiles': 'Family · Profiles',
    '/vault': 'Records · Vault',
    '/medications': 'Records · Medications',
    '/appointments': 'Records · Appointments',
    '/doctors': 'Care · Doctors',
    '/visits': 'Care · Visits',
    '/prescriptions': 'Care · Prescriptions',
    '/fitness': 'Wellness · Fitness',
    '/fitness/devices': 'Wellness · Connected Apps',
    '/vaccinations': 'Wellness · Vaccinations',
    '/intelligence': 'Wellness · Intelligence',
    '/ai-companion': 'Family · AI Companion',
    '/pregnancy': 'Family · Pregnancy',
    '/admin': 'Platform · Admin',
    '/admin/providers': 'Platform · Doctors',
    '/admin/hospitals': 'Platform · Hospitals',
    '/admin/users': 'Platform · Users',
    '/admin/settings': 'Platform · Settings',
    '/admin/broadcasts': 'Platform · Broadcasts',
    '/admin/support': 'Platform · Support',
    '/admin/content': 'Platform · Content',
    '/admin/logs': 'Platform · Logs',
  };
  return breadcrumbs[pathname] || null;
}

import { useRouter } from 'next/navigation';
import { useProfileStore } from '@/lib/store';
import { formatProfileName } from '@/lib/utils';
import { AvatarImage } from '@/components/ui/avatar';

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { setMobileSidebarOpen } = useUIStore();
  const { notifications } = useNotificationStore();
  const { markAllAsRead } = useNotificationStore();
  const { user, logout } = useAuthStore();
  const { profiles } = useProfileStore();

  const primaryProfile = profiles.length > 0 ? profiles[0] : null;
  const displayName = primaryProfile ? formatProfileName(primaryProfile) : user?.name;

  const handleLogout = async () => {
    await logout();
    window.location.href = '/';
  };
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const { t } = useTranslation();

  const unreadCount = notifications.filter(n => !n.read).length;
  const pageTitleKey = getPageTitleKey(pathname);
  const pageTitle = pageTitleKey ? t(pageTitleKey) : 'HealthyFamily';
  const breadcrumb = getPageBreadcrumb(pathname);

  const initials = displayName
    ? displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  if (!mounted) {
    return (
      <header className="sticky top-0 z-30 h-16 border-b border-border bg-background">
        <div className="flex items-center justify-between h-full px-6 lg:px-10" />
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="flex items-center justify-between h-full px-6 lg:px-10">
        {/* Left: Mobile menu + title */}
        <div className="flex items-center gap-4">
          <div>
            {breadcrumb && (
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground/60 mb-0.5">
                {breadcrumb}
              </p>
            )}
            <h1 className="text-lg font-bold text-foreground tracking-tight">{pageTitle}</h1>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          {primaryProfile && (
            <div className="hidden sm:flex items-center gap-2 mr-2 cursor-pointer hover:bg-muted p-1.5 rounded-lg transition-colors" onClick={() => router.push('/milestones')}>
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary">
                <span className="text-[10px] font-bold">L{primaryProfile.level || 1}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold leading-tight">{primaryProfile.xp || 0} XP</span>
              </div>
            </div>
          )}
          <div className="hidden md:block mr-2">
            <PushNotificationManager />
          </div>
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

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="relative p-2.5 rounded-lg hover:bg-muted transition-colors touch-target"
              aria-label={`${unreadCount} unread notifications`}
            >
              <Bell className="w-[18px] h-[18px] text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-destructive text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <button
                    className="text-xs text-primary hover:underline"
                    onClick={markAllAsRead}
                  >
                    Mark all read
                  </button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {notifications.slice(0, 5).map((n) => (
                  <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-1 py-3 cursor-pointer">
                    <div className="flex items-center gap-2 w-full">
                      <span className="text-sm font-medium line-clamp-1">{n.title}</span>
                      {!n.read && <span className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />}
                    </div>
                    <span className="text-xs text-muted-foreground line-clamp-2">{n.message}</span>
                  </DropdownMenuItem>
                ))}
                {notifications.length === 0 && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No notifications
                  </div>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Divider */}
          <div className="w-px h-6 bg-border mx-1.5 hidden md:block" />

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-muted transition-colors touch-target">
              <Avatar className="w-8 h-8">
                {primaryProfile?.avatarUrl && (
                  <AvatarImage src={primaryProfile.avatarUrl} alt={displayName} />
                )}
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden md:block text-sm font-semibold text-foreground">{displayName}</span>
              <ChevronDown className="hidden md:block w-3.5 h-3.5 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{displayName}</span>
                  <span className="text-xs text-muted-foreground">{user?.email}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => router.push(`/profiles/${primaryProfile?.id || ''}`)} className="cursor-pointer">
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/settings')} className="cursor-pointer">
                  Settings
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
