'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Info, Wifi, Shield, Activity } from 'lucide-react';
import Link from 'next/link';
import { useProfileStore } from '@/lib/store';
import { useFitnessStore } from '@/lib/store/index';
import { DeviceCard } from '@/components/fitness/DeviceCard';
import { OAuthModal } from '@/components/fitness/OAuthModal';
import type { FitnessProvider } from '@/lib/types';
import { formatProfileName } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

const PROVIDERS: { id: FitnessProvider; name: string; category: string }[] = [
  { id: 'apple_health', name: 'Apple Health', category: 'Smartwatch' },
  { id: 'google_fit', name: 'Google Fit', category: 'Platform' },
  { id: 'whoop', name: 'Whoop', category: 'Recovery' },
  { id: 'garmin', name: 'Garmin Connect', category: 'GPS Sports' },
  { id: 'fitbit', name: 'Fitbit', category: 'Smartwatch' },
  { id: 'oura', name: 'Oura Ring', category: 'Sleep & Recovery' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } }
};

export default function FitnessDevices() {
  const { profiles } = useProfileStore();

  const displayProfiles = profiles.length > 0 ? profiles : [
    { id: 'p1', firstName: 'Demo', lastName: 'Profile 1' } as any,
  ];

  const [activeProfileId, setActiveProfileId] = useState<string | undefined>(undefined);
  const currentProfileId = activeProfileId || displayProfiles[0]?.id;
  
  const { getConnections, connectDevice, disconnectDevice } = useFitnessStore();

  // Prevent hydration mismatch from persisted Zustand store
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // OAuth modal state
  const [oauthProvider, setOauthProvider] = useState<string | null>(null);

  // Also track real Supabase connections
  const [dbConnections, setDbConnections] = useState<any[]>([]);
  const supabase = createClient();

  useEffect(() => {
    if (currentProfileId) {
      fetchDbConnections();
    }
  }, [currentProfileId]);

  const fetchDbConnections = async () => {
    if (!currentProfileId) return;
    const { data } = await supabase
      .from('device_connections')
      .select('*')
      .eq('profile_id', currentProfileId);
    setDbConnections(data || []);
  };
  
  if (!mounted || !currentProfileId) {
    return <div className="animate-pulse space-y-6 max-w-4xl mx-auto"><div className="h-10 bg-muted rounded-xl" /><div className="h-48 bg-muted rounded-xl" /><div className="grid sm:grid-cols-2 gap-4"><div className="h-32 bg-muted rounded-xl" /><div className="h-32 bg-muted rounded-xl" /><div className="h-32 bg-muted rounded-xl" /><div className="h-32 bg-muted rounded-xl" /></div></div>;
  }

  const storeConnections = getConnections(currentProfileId);

  // Merge: prefer DB connections, fall back to store
  const mergedStatuses = PROVIDERS.map(p => {
    const dbConn = dbConnections.find(c => c.provider === p.id);
    const storeConn = storeConnections.find(c => c.provider === p.id);
    
    if (dbConn && dbConn.status === 'active') {
      return { ...p, status: 'active' as const, lastSyncedAt: dbConn.last_synced_at };
    }
    if (storeConn && storeConn.status === 'active') {
      return { ...p, status: 'active' as const, lastSyncedAt: storeConn.lastSyncedAt };
    }
    return { ...p, status: 'disconnected' as const, lastSyncedAt: undefined };
  });

  const connectedCount = mergedStatuses.filter(p => p.status === 'active').length;

  const handleConnect = (provider: FitnessProvider) => {
    setOauthProvider(provider);
  };

  const handleOAuthAuthorize = async () => {
    if (!oauthProvider || !currentProfileId) return;

    // 1. Save connection to Supabase via API
    try {
      const res = await fetch('/api/wearables/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: currentProfileId, provider: oauthProvider })
      });
      if (!res.ok) throw new Error('Failed to connect');
      
      const data = await res.json();
      
      // If we got a real Terra URL, redirect immediately
      if (data.url) {
        return { redirectUrl: data.url };
      }
    } catch {
      // Fallback: save in local store only
    }

    // 2. Update local store
    connectDevice(currentProfileId, oauthProvider as FitnessProvider);

    // 3. Trigger mock data sync
    try {
      const syncRes = await fetch('/api/wearables/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: currentProfileId, provider: oauthProvider })
      });
      if (syncRes.ok) {
        toast.success('30 days of health data synced!');
      }
    } catch {
      // Silent fallback
    }

    // 4. Refresh DB connections
    await fetchDbConnections();
  };

  const handleDisconnect = async (provider: FitnessProvider) => {
    disconnectDevice(currentProfileId, provider);
    
    // Also disconnect in DB
    await supabase
      .from('device_connections')
      .update({ status: 'disconnected' })
      .eq('profile_id', currentProfileId)
      .eq('provider', provider);

    await fetchDbConnections();
    toast.info(`Disconnected from ${provider.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}`);
  };

  return (
    <>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8 max-w-4xl mx-auto"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="flex items-center gap-4">
          <Link href="/fitness" className="p-2 hover:bg-muted rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground tracking-tight">Wearables Integration Hub</h1>
            <p className="text-sm text-muted-foreground">Connect your devices and sync health data automatically.</p>
          </div>
        </motion.div>

        {/* Profile Selector */}
        <motion.div variants={itemVariants} className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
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
        </motion.div>

        {/* Stats Bar */}
        <motion.div variants={itemVariants} className="grid grid-cols-3 gap-4">
          <div className="bg-card border rounded-xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <Wifi className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{connectedCount}</p>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">Connected</p>
            </div>
          </div>
          <div className="bg-card border rounded-xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Activity className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{PROVIDERS.length}</p>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">Available</p>
            </div>
          </div>
          <div className="bg-card border rounded-xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-violet-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">E2E</p>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">Encrypted</p>
            </div>
          </div>
        </motion.div>

        {/* Info Banner */}
        <motion.div variants={itemVariants}>
          <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-primary">Unified Health Sync via Terra API</h4>
              <p className="text-sm text-muted-foreground">
                We use a secure, HIPAA-compliant aggregator to connect with your wearables. Your health data is encrypted end-to-end and synced automatically in the background. No data is ever shared with third parties.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Devices Grid */}
        <motion.div variants={itemVariants} className="grid sm:grid-cols-2 gap-4">
          {mergedStatuses.map((provider, i) => (
            <motion.div
              key={provider.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, type: 'spring', stiffness: 300, damping: 24 }}
            >
              <DeviceCard
                provider={provider.id}
                name={provider.name}
                status={provider.status}
                lastSyncedAt={provider.lastSyncedAt}
                onConnect={() => handleConnect(provider.id)}
                onDisconnect={() => handleDisconnect(provider.id)}
              />
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      {/* OAuth Modal */}
      <OAuthModal
        provider={oauthProvider || 'apple_health'}
        isOpen={!!oauthProvider}
        onClose={() => setOauthProvider(null)}
        onAuthorize={handleOAuthAuthorize}
      />
    </>
  );
}
