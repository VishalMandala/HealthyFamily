'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Watch, Info } from 'lucide-react';
import Link from 'next/link';
import { useProfileStore } from '@/lib/store';
import { useFitnessStore } from '@/lib/store/index';
import { DeviceCard } from '@/components/fitness/DeviceCard';
import type { FitnessProvider } from '@/lib/types';
import { formatProfileName } from '@/lib/utils';

const PROVIDERS: { id: FitnessProvider; name: string }[] = [
  { id: 'apple_health', name: 'Apple Health' },
  { id: 'google_fit', name: 'Google Fit' },
  { id: 'whoop', name: 'Whoop' },
  { id: 'garmin', name: 'Garmin Connect' },
  { id: 'fitbit', name: 'Fitbit' },
  { id: 'oura', name: 'Oura Ring' },
];

export default function FitnessDevices() {
  const { profiles } = useProfileStore();
  
  const displayProfiles = profiles.length > 0 ? profiles : [
    { id: 'p1', firstName: 'Demo', lastName: 'Profile 1' } as any,
    { id: 'p2', firstName: 'Demo', lastName: 'Profile 2' } as any
  ];

  const [activeProfileId, setActiveProfileId] = useState<string | undefined>(undefined);
  const currentProfileId = activeProfileId || displayProfiles[0]?.id;
  
  const { getConnections, connectDevice, disconnectDevice } = useFitnessStore();
  
  if (!currentProfileId) return null;

  const connections = getConnections(currentProfileId);

  const handleConnect = (provider: FitnessProvider) => {
    connectDevice(currentProfileId, provider);
  };

  const handleDisconnect = (provider: FitnessProvider) => {
    disconnectDevice(currentProfileId, provider);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/fitness" className="p-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-muted-foreground" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Connected Apps & Devices</h1>
          <p className="text-sm text-muted-foreground">Sync your health data automatically from wearables.</p>
        </div>
      </div>

      {/* Profile Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {displayProfiles.map((profile) => (
          <button
            key={profile.id}
            onClick={() => setActiveProfileId(profile.id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex-shrink-0 ${
              currentProfileId === profile.id
                ? 'bg-foreground text-background shadow-md'
                : 'bg-card border text-muted-foreground hover:bg-muted'
            }`}
          >
            {formatProfileName(profile)}
          </button>
        ))}
      </div>

      {/* Info Banner */}
      <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-primary">Unified Health Sync</h4>
          <p className="text-sm text-muted-foreground">
            We use a secure aggregator to sync your fitness data. Data is synced automatically in the background and stored securely in your family vault.
          </p>
        </div>
      </div>

      {/* Devices Grid */}
      <div className="grid sm:grid-cols-2 gap-4">
        {PROVIDERS.map((provider) => {
          const connection = connections.find(c => c.provider === provider.id);
          const status = connection ? connection.status : 'disconnected';
          
          return (
            <DeviceCard
              key={provider.id}
              provider={provider.id}
              name={provider.name}
              status={status}
              lastSyncedAt={connection?.lastSyncedAt}
              onConnect={() => handleConnect(provider.id)}
              onDisconnect={() => handleDisconnect(provider.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
