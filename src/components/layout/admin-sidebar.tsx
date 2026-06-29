'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, UserCircle, ShieldCheck,
  Settings, LogOut, X, ChevronLeft, ChevronRight, Activity, ArrowLeft,
  Building2, Megaphone, LifeBuoy, BookOpen, Terminal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/lib/store';

const adminNavItems = [
  { href: '/admin', label: 'Analytics Dashboard', icon: LayoutDashboard, category: 'OVERVIEW' },
  { href: '/admin/providers', label: 'Providers', icon: Users, category: 'MANAGEMENT' },
  { href: '/admin/hospitals', label: 'Hospitals & Clinics', icon: Building2, category: 'MANAGEMENT' },
  { href: '/admin/users', label: 'User Directory', icon: UserCircle, category: 'MANAGEMENT' },
  { href: '/admin/broadcasts', label: 'Broadcasts', icon: Megaphone, category: 'COMMUNICATION' },
  { href: '/admin/support', label: 'Support Tickets', icon: LifeBuoy, category: 'COMMUNICATION' },
  { href: '/admin/disputes', label: 'Resolution Center', icon: ShieldCheck, category: 'COMMUNICATION' },
  { href: '/admin/content', label: 'Content Manager', icon: BookOpen, category: 'SYSTEM' },
  { href: '/admin/logs', label: 'Health & Logs', icon: Terminal, category: 'SYSTEM' },
];

const bottomItems = [
  { href: '/admin/settings', label: 'Platform Settings', icon: Settings },
  { href: '/', label: 'Exit to App', icon: ArrowLeft },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar, mobileSidebarOpen, setMobileSidebarOpen } = useUIStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  // Group items by category for clean visual separation
  const categories = ['OVERVIEW', 'MANAGEMENT', 'COMMUNICATION', 'SYSTEM'];
  const grouped = categories.map(cat => ({
    name: cat,
    items: adminNavItems.filter(item => item.category === cat),
  }));

  return (
    <>
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full flex flex-col bg-sidebar/80 backdrop-blur-xl border-r border-sidebar-border/50 shadow-glass transition-all duration-300 ease-in-out',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 h-[68px] border-b border-sidebar-border flex-shrink-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground flex-shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="text-[15px] font-bold tracking-tight text-foreground leading-tight">HealthyFamily Admin</span>
              <span className="text-[11px] text-muted-foreground font-medium">Platform Management</span>
            </div>
          )}
          {/* Mobile close */}
          <button
            className="ml-auto lg:hidden p-1.5 rounded-lg hover:bg-muted transition-colors touch-target"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav items — grouped by category */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 custom-scrollbar" aria-label="Admin navigation">
          {grouped.map((group) => (
            <div key={group.name} className="mb-1">
              {!sidebarCollapsed && (
                <p className="px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/70 select-none">
                  {group.name}
                </p>
              )}
              {sidebarCollapsed && <div className="h-3" />}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 group touch-target',
                        isActive
                          ? 'bg-primary/10 text-primary font-semibold'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className={cn(
                        'w-[18px] h-[18px] flex-shrink-0 transition-colors',
                        isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                      )} />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom section */}
        <div className="border-t border-sidebar-border px-3 py-3 space-y-0.5">
          {bottomItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 touch-target',
                  isActive
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className={cn('w-[18px] h-[18px] flex-shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </Link>
            );
          })}

          {/* Collapse toggle (desktop only) */}
          <button
            className="hidden lg:flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors w-full touch-target"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-[18px] h-[18px] flex-shrink-0" />
            ) : (
              <>
                <ChevronLeft className="w-[18px] h-[18px] flex-shrink-0" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
