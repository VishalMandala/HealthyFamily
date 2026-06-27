'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Pill, Plus, FolderHeart, Menu,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/lib/store';
import { useTranslation } from '@/lib/store/language-store';

const navItems = [
  { href: '/dashboard', label: 'Home', translationKey: 'bottom_nav.home', icon: LayoutDashboard },
  { href: '/medications', label: 'Meds', translationKey: 'bottom_nav.meds', icon: Pill },
  { href: 'FAB', label: 'Add', translationKey: 'bottom_nav.add', icon: Plus },
  { href: '/vault', label: 'Vault', translationKey: 'bottom_nav.vault', icon: FolderHeart },
  { href: 'MENU', label: 'More', translationKey: 'bottom_nav.more', icon: Menu },
];

export function BottomNav() {
  const pathname = usePathname();
  const { setMobileSidebarOpen } = useUIStore();
  const { t } = useTranslation();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-background/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)]"
      aria-label="Bottom navigation"
    >
      <div className="flex items-center justify-between px-2 h-16 max-w-md mx-auto relative">
        {navItems.map((item) => {
          if (item.href === 'FAB') {
            return (
              <div key="fab" className="relative flex justify-center w-full max-w-[20%]">
                <button
                  className="absolute -top-6 flex items-center justify-center w-12 h-12 bg-primary text-primary-foreground rounded-full shadow-lg hover:scale-105 active:scale-95 transition-transform"
                  aria-label="Add new action"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
            );
          }

          if (item.href === 'MENU') {
            return (
              <button
                key="menu"
                onClick={() => setMobileSidebarOpen(true)}
                className="flex flex-col items-center justify-center w-full max-w-[20%] gap-1 py-1 touch-target text-muted-foreground hover:text-foreground transition-colors"
                aria-label={item.label}
              >
                <Menu className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-none">{t(item.translationKey)}</span>
              </button>
            );
          }

          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center w-full max-w-[20%] gap-1 py-1 touch-target transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              <div className="relative">
                <item.icon className="w-5 h-5" />
                {isActive && (
                  <motion.div
                    layoutId="bottomNavIndicator"
                    className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary"
                  />
                )}
              </div>
              <span className={cn(
                "text-[10px] font-medium leading-none",
                isActive ? "font-semibold" : ""
              )}>
                {t(item.translationKey)}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
