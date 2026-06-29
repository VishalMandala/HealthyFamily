'use client';

import React from 'react';
import { HealthChat } from '@/components/chat/HealthChat';
import { Sparkles } from 'lucide-react';
import Image from 'next/image';

export default function AICompanionPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div className="relative overflow-hidden rounded-2xl border bg-primary/5 p-6 lg:p-8 shadow-sm">
        <Image
          src="/images/banner_ai_briefings.png"
          alt="AI Companion"
          fill
          className="object-cover object-right opacity-40"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent pointer-events-none" />
        
        <div className="relative z-10 max-w-lg">
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2 drop-shadow-sm">
            <Sparkles className="w-8 h-8 text-primary" />
            AI Health Companion
          </h1>
          <p className="text-muted-foreground mt-2 font-medium drop-shadow-sm">
            Ask questions about your health records, family profiles, or medical terminology.
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-[400px]">
        <HealthChat />
      </div>
    </div>
  );
}
