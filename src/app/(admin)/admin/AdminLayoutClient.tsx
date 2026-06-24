'use client';

import React from 'react';
import { useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed } = useUIStore();

  return (
    <div
      className={cn(
        'transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]'
      )}
    >
      {children}
    </div>
  );
}
