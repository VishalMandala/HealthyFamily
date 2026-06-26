'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Unplug, Zap, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// High-quality SVG brand logos for each provider
const PROVIDER_LOGOS: Record<string, React.ReactNode> = {
  apple_health: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
    </svg>
  ),
  google_fit: (
    <svg viewBox="0 0 24 24" className="w-7 h-7">
      <path d="M12 2L6.5 7.5 12 13l5.5-5.5z" fill="#4285F4"/>
      <path d="M6.5 7.5L2 12l4.5 4.5L12 11z" fill="#EA4335"/>
      <path d="M12 13l5.5 5.5L22 14l-4.5-4.5z" fill="#34A853"/>
      <path d="M6.5 16.5L12 22l5.5-5.5L12 11z" fill="#FBBC04"/>
    </svg>
  ),
  whoop: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2"/>
      <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2"/>
      <circle cx="12" cy="12" r="2" fill="currentColor"/>
    </svg>
  ),
  garmin: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
      <path d="M12 6v6l4 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  fitbit: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <circle cx="12" cy="4" r="2"/><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="20" r="2"/>
      <circle cx="6" cy="8" r="1.5"/><circle cx="18" cy="8" r="1.5"/>
      <circle cx="6" cy="16" r="1.5"/><circle cx="18" cy="16" r="1.5"/>
    </svg>
  ),
  oura: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/>
    </svg>
  ),
  samsung_health: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  ),
  polar: (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
      <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
    </svg>
  ),
};

const PROVIDER_COLORS: Record<string, { bg: string; text: string; accent: string; glow: string }> = {
  apple_health: { bg: 'from-pink-500/10 to-red-500/10', text: 'text-pink-600 dark:text-pink-400', accent: 'border-pink-500/20', glow: 'shadow-pink-500/10' },
  google_fit:   { bg: 'from-blue-500/10 to-green-500/10', text: 'text-blue-600 dark:text-blue-400', accent: 'border-blue-500/20', glow: 'shadow-blue-500/10' },
  whoop:        { bg: 'from-teal-500/10 to-cyan-500/10', text: 'text-teal-600 dark:text-teal-400', accent: 'border-teal-500/20', glow: 'shadow-teal-500/10' },
  garmin:       { bg: 'from-blue-500/10 to-indigo-500/10', text: 'text-blue-700 dark:text-blue-400', accent: 'border-blue-500/20', glow: 'shadow-blue-500/10' },
  fitbit:       { bg: 'from-cyan-500/10 to-teal-500/10', text: 'text-cyan-600 dark:text-cyan-400', accent: 'border-cyan-500/20', glow: 'shadow-cyan-500/10' },
  oura:         { bg: 'from-violet-500/10 to-purple-500/10', text: 'text-violet-600 dark:text-violet-400', accent: 'border-violet-500/20', glow: 'shadow-violet-500/10' },
  samsung_health: { bg: 'from-blue-500/10 to-sky-500/10', text: 'text-sky-600 dark:text-sky-400', accent: 'border-sky-500/20', glow: 'shadow-sky-500/10' },
  polar:        { bg: 'from-red-500/10 to-orange-500/10', text: 'text-red-600 dark:text-red-400', accent: 'border-red-500/20', glow: 'shadow-red-500/10' },
};

const PROVIDER_DESCRIPTIONS: Record<string, string> = {
  apple_health: 'Steps, Heart Rate, Sleep, Workouts',
  google_fit: 'Activity, Heart Rate, Nutrition',
  whoop: 'Strain, Recovery, Sleep Analysis',
  garmin: 'GPS Activities, HR, Body Battery',
  fitbit: 'Steps, Sleep Stages, SpO2',
  oura: 'Readiness, Sleep, Temperature',
  samsung_health: 'Activity, Heart Rate, Stress',
  polar: 'Training Load, HR Zones, Sleep',
};

interface DeviceCardProps {
  provider: string;
  name: string;
  status: 'active' | 'disconnected' | 'expired';
  lastSyncedAt?: string;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function DeviceCard({ provider, name, status, lastSyncedAt, onConnect, onDisconnect }: DeviceCardProps) {
  const isActive = status === 'active';
  const colors = PROVIDER_COLORS[provider] || PROVIDER_COLORS.apple_health;
  const logo = PROVIDER_LOGOS[provider];
  const description = PROVIDER_DESCRIPTIONS[provider] || 'Health & Fitness Data';

  return (
    <Card className={`border bg-card overflow-hidden transition-all duration-300 hover:shadow-lg ${isActive ? colors.glow : ''} ${isActive ? colors.accent : ''}`}>
      <CardContent className="p-0">
        {/* Gradient header strip */}
        <div className={`h-1.5 w-full bg-gradient-to-r ${colors.bg}`} />
        
        <div className="p-5 space-y-4">
          {/* Top row: Logo + Name + Status */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors.bg} flex items-center justify-center flex-shrink-0 ${colors.text}`}>
                {logo}
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-sm text-foreground">{name}</h4>
                <p className="text-[11px] text-muted-foreground leading-tight">{description}</p>
              </div>
            </div>
            
            {isActive && (
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] px-2 py-0.5 h-5 flex-shrink-0 gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Active
              </Badge>
            )}
          </div>

          {/* Bottom row: Sync info + Action */}
          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            {isActive ? (
              <>
                <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <RefreshCw className="w-3 h-3" />
                  {lastSyncedAt ? `Synced ${formatDistanceToNow(new Date(lastSyncedAt), { addSuffix: true })}` : 'Never synced'}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDisconnect}
                  className="text-[11px] h-7 px-2.5 text-destructive/70 hover:text-destructive hover:bg-destructive/10 gap-1"
                >
                  <Unplug className="w-3 h-3" />
                  Disconnect
                </Button>
              </>
            ) : (
              <>
                <span className="text-[11px] text-muted-foreground">Not connected</span>
                <Button
                  size="sm"
                  onClick={onConnect}
                  className={`text-[11px] h-7 px-3 gap-1.5 bg-foreground text-background hover:bg-foreground/90`}
                >
                  <Zap className="w-3 h-3" />
                  Connect
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
