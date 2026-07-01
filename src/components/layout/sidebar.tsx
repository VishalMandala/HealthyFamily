'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, UserCircle, FolderHeart, Pill,
  CalendarDays, FileText, Bot, ShieldAlert, Baby, ChevronLeft,
  ChevronRight, Heart, Settings, LogOut, X, Syringe, TrendingUp,
  Stethoscope, ClipboardList, Activity, Search, Video, Shield
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/lib/store';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/lib/store/language-store';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', translationKey: 'nav.dashboard', icon: LayoutDashboard, category: 'OVERVIEW' },
  { href: '/profiles', label: 'Profiles', translationKey: 'nav.profiles', icon: UserCircle, category: 'OVERVIEW' },
  { href: '/vault', label: 'Health Vault', translationKey: 'nav.vault', icon: FolderHeart, category: 'RECORDS' },
  { href: '/insurance', label: 'Insurance Wallet', translationKey: 'nav.insurance', icon: Shield, category: 'RECORDS' },
  { href: '/medications', label: 'Medications', translationKey: 'nav.medications', icon: Pill, category: 'RECORDS' },
  { href: '/appointments', label: 'Appointments', translationKey: 'nav.appointments', icon: CalendarDays, category: 'RECORDS' },
  { href: '/find-doctors', label: 'Find Doctors', translationKey: 'nav.find_doctors', icon: Search, category: 'CARE' },
  { href: '/doctors', label: 'My Doctors', translationKey: 'nav.my_doctors', icon: Stethoscope, category: 'CARE' },
  { href: '/telemedicine', label: 'Telemedicine', translationKey: 'nav.telemedicine', icon: Video, category: 'CARE' },
  { href: '/visits', label: 'Visits', translationKey: 'nav.visits', icon: ClipboardList, category: 'CARE' },
  { href: '/prescriptions', label: 'Prescriptions', translationKey: 'nav.prescriptions', icon: FileText, category: 'CARE' },
  // { href: '/fitness', label: 'Fitness', translationKey: 'nav.fitness', icon: Activity, category: 'WELLNESS' },
  { href: '/vaccinations', label: 'Vaccinations', translationKey: 'nav.vaccinations', icon: Syringe, category: 'WELLNESS' },
  { href: '/intelligence', label: 'Intelligence', translationKey: 'nav.intelligence', icon: TrendingUp, category: 'WELLNESS' },
  { href: '/discharge-care', label: 'Discharge Care', translationKey: 'nav.discharge_care', icon: Heart, category: 'WELLNESS' },
  { href: '/screenings', label: 'Screenings', translationKey: 'nav.screenings', icon: ShieldAlert, category: 'WELLNESS' },
  { href: '/milestones', label: 'Milestones', translationKey: 'nav.milestones', icon: Baby, category: 'FAMILY' },
  { href: '/ai-companion', label: 'AI Companion', translationKey: 'nav.ai_companion', icon: Bot, badge: 'AI', category: 'FAMILY' },
  { href: '/emergency', label: 'Emergency', translationKey: 'nav.emergency', icon: ShieldAlert, category: 'FAMILY' },
  { href: '/dashboard/emergency-vault', label: 'Offline Vault', translationKey: 'nav.offline_vault', icon: ShieldAlert, category: 'FAMILY' },
  { href: '/pregnancy', label: 'Pregnancy', translationKey: 'nav.pregnancy', icon: Baby, category: 'FAMILY' },
];

const bottomItems: { href: string; label: string; icon: any }[] = [];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar, mobileSidebarOpen, setMobileSidebarOpen } = useUIStore();
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  // Group items by category for clean visual separation
  const categories = ['OVERVIEW', 'RECORDS', 'CARE', 'WELLNESS', 'FAMILY'];
  const grouped = categories.map(cat => ({
    name: cat,
    items: navItems.filter(item => item.category === cat),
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
            <Heart className="w-4 h-4" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="text-[15px] font-bold tracking-tight text-foreground leading-tight">HealthyFamily</span>
              <span className="text-[11px] text-muted-foreground font-medium">Family Healthcare OS</span>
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
        <nav className="flex-1 overflow-y-auto py-3 px-3 custom-scrollbar" aria-label="Main navigation">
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
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                  const Icon = item.icon;
                  const key = `nav.${item.href.replace('/', '').replace('-', '_')}`;
                  const translatedLabel = t(key) !== key ? t(key) : item.label;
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
                        <span className={cn(
                          "font-medium transition-all duration-300 whitespace-nowrap",
                          sidebarCollapsed ? "opacity-0 w-0 translate-x-2" : "opacity-100 w-auto translate-x-0",
                          isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                        )}>
                          {item.translationKey ? t(item.translationKey) : item.label}
                        </span>
                      )}
                      {!sidebarCollapsed && item.badge && (
                        <Badge variant="secondary" className="ml-auto text-[9px] px-1.5 py-0 h-[18px] bg-primary/10 text-primary border-0 font-bold">
                          {item.badge}
                        </Badge>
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
