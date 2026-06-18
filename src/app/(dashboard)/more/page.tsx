'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users, UserCircle, FileText, Bot, ShieldAlert, Baby,
  Settings, ChevronRight, Heart,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const moreItems = [
  { href: '/family', label: 'Family', icon: Users, color: '#2563EB' },
  { href: '/profiles', label: 'Profiles', icon: UserCircle, color: '#14B8A6' },
  { href: '/prescriptions', label: 'Prescriptions', icon: FileText, color: '#F59E0B' },
  { href: '/ai-companion', label: 'AI Companion', icon: Bot, color: '#8B5CF6' },
  { href: '/emergency', label: 'Emergency Card', icon: ShieldAlert, color: '#EF4444' },
  { href: '/pregnancy', label: 'Pregnancy', icon: Baby, color: '#EC4899' },
  { href: '/settings', label: 'Settings', icon: Settings, color: '#64748B' },
];

export default function MorePage() {
  return (
    <div className="space-y-3 animate-fade-in">
      {moreItems.map((item) => {
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href}>
            <Card className="card-healthcare">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-2.5 rounded-xl" style={{ backgroundColor: `${item.color}12` }}>
                  <Icon className="w-5 h-5" style={{ color: item.color }} />
                </div>
                <span className="flex-1 text-sm font-medium text-foreground">{item.label}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
