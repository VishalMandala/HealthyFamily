'use client';

import React from 'react';
import { HealthChat } from '@/components/chat/HealthChat';
import { Sparkles } from 'lucide-react';

export default function AICompanionPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Sparkles className="w-8 h-8 text-primary" />
          AI Health Companion
        </h1>
        <p className="text-muted-foreground mt-1">
          Ask questions about your health records, family profiles, or medical terminology.
        </p>
      </div>

      <div className="flex-1 min-h-[400px]">
        <HealthChat />
      </div>
    </div>
  );
}
