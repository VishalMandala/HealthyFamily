'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Package, Inbox, Settings, LayoutDashboard, 
  ChevronLeft, ChevronRight, X, Pill, GraduationCap
} from 'lucide-react';
import { useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export const PHARMACY_NAV_GROUPS = [
  {
    category: 'STORE',
    items: [
      { name: 'Dashboard', href: '/pharmacy-dashboard', icon: LayoutDashboard },
    ]
  },
  {
    category: 'ORDERS',
    items: [
      { name: 'Incoming Prescriptions', href: '/pharmacy-dashboard/pharmacy/orders', icon: Inbox },
      { name: 'Inventory', href: '/pharmacy-dashboard/pharmacy/inventory', icon: Package },
    ]
  },
  {
    category: 'TRAINING',
    items: [
      { name: 'Academy', href: '/pharmacy-dashboard/academy', icon: GraduationCap },
    ]
  },
  {
    category: 'PREFERENCES',
    items: [
      { name: 'Settings', href: '/pharmacy-dashboard/pharmacy/settings', icon: Settings },
    ]
  }
];

export function PharmacySidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar, mobileSidebarOpen, setMobileSidebarOpen } = useUIStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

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
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-600 text-white flex-shrink-0">
            <Pill className="w-4 h-4" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="text-[15px] font-bold tracking-tight text-foreground leading-tight">Pharmacy Portal</span>
              <span className="text-[11px] text-muted-foreground font-medium">HealthyFamily Network</span>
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

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-5 px-3 custom-scrollbar" aria-label="Pharmacy navigation">
          <div className="space-y-6">
            {PHARMACY_NAV_GROUPS.map((group, idx) => (
              <div key={idx} className="space-y-1">
                {!sidebarCollapsed && (
                  <h4 className="px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase mb-2">
                    {group.category}
                  </h4>
                )}
                {group.items.map((item) => {
                  const isActive = pathname === item.href || (pathname.startsWith(item.href + '/') && item.href !== '/pharmacy-dashboard');
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 group touch-target',
                        isActive
                          ? 'bg-emerald-600/10 text-emerald-600 font-semibold'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className={cn(
                        'w-[18px] h-[18px] flex-shrink-0 transition-colors',
                        isActive ? 'text-emerald-600' : 'text-muted-foreground group-hover:text-foreground'
                      )} />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.name}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </nav>

        {/* Bottom section */}
        <div className="border-t border-sidebar-border px-3 py-3 space-y-0.5">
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
