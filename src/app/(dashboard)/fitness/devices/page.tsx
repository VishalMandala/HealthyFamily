'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Activity, Watch, Loader2, Link2, Unlink } from 'lucide-react';
import { toast } from 'sonner';

type DeviceConnection = {
  id: string;
  provider: string;
  status: string;
  last_synced_at: string;
};

const PROVIDERS = [
  { id: 'apple_health', name: 'Apple Health', icon: '🍎' },
  { id: 'google_fit', name: 'Google Fit', icon: '🤖' },
  { id: 'whoop', name: 'Whoop', icon: '⚫' },
  { id: 'garmin', name: 'Garmin', icon: '⌚' }
];

export default function DeviceConnectionsPage() {
  const supabase = createClient();
  const [connections, setConnections] = useState<DeviceConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  useEffect(() => {
    fetchConnections();
  }, [supabase]);

  async function fetchConnections() {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return;

    // Assuming we manage devices for the primary family member for now
    const { data: familyMember } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', userData.user.id)
      .single();

    if (familyMember?.family_id) {
      const { data: profile } = await supabase
        .from('patient_profiles')
        .select('id')
        .eq('family_id', familyMember.family_id)
        .limit(1)
        .single();
        
      if (profile) {
        setProfileId(profile.id);
        const { data } = await supabase
          .from('device_connections')
          .select('*')
          .eq('profile_id', profile.id)
          .eq('status', 'active');
          
        if (data) setConnections(data);
      }
    }
    setLoading(false);
  }

  const handleConnect = async (providerId: string) => {
    if (!profileId) return;
    setIsProcessing(providerId);

    // MOCK: Simulate OAuth Connection Delay
    await new Promise(res => setTimeout(res, 1500));

    const { error } = await supabase
      .from('device_connections')
      .upsert({
        profile_id: profileId,
        provider: providerId,
        provider_user_id: `mock_user_${Math.random().toString(36).substring(7)}`,
        status: 'active',
      }, { onConflict: 'profile_id, provider' });

    if (error) {
      toast.error('Failed to connect device');
    } else {
      toast.success('Device connected successfully!');
      fetchConnections();
    }
    setIsProcessing(null);
  };

  const handleDisconnect = async (id: string, providerId: string) => {
    setIsProcessing(providerId);
    
    // MOCK: Simulate API Call
    await new Promise(res => setTimeout(res, 800));

    const { error } = await supabase
      .from('device_connections')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to disconnect device');
    } else {
      toast.success('Device disconnected');
      fetchConnections();
    }
    setIsProcessing(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Watch className="w-8 h-8 text-primary" />
          Wearable Devices
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Connect your fitness trackers to automatically sync steps, heart rate, and sleep data. Earn XP for staying active!
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {PROVIDERS.map((provider) => {
          const connection = connections.find(c => c.provider === provider.id);
          const isConnected = !!connection;

          return (
            <Card key={provider.id} className={`overflow-hidden transition-all ${isConnected ? 'border-primary/50 shadow-sm' : ''}`}>
              <CardHeader className="pb-4 border-b bg-muted/20">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{provider.icon}</span>
                    <CardTitle className="text-lg">{provider.name}</CardTitle>
                  </div>
                  {isConnected && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Connected
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-4 pb-2">
                <CardDescription>
                  Sync your daily activity and sleep metrics directly from {provider.name}.
                </CardDescription>
                {isConnected && connection.last_synced_at && (
                  <div className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    Last synced: {new Date(connection.last_synced_at).toLocaleString()}
                  </div>
                )}
              </CardContent>
              <CardFooter className="bg-muted/10 pt-4">
                {isConnected ? (
                  <Button 
                    variant="outline" 
                    className="w-full text-destructive hover:text-destructive hover:bg-destructive/5"
                    onClick={() => handleDisconnect(connection.id, provider.id)}
                    disabled={isProcessing === provider.id}
                  >
                    {isProcessing === provider.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlink className="w-4 h-4 mr-2" />}
                    Disconnect
                  </Button>
                ) : (
                  <Button 
                    className="w-full"
                    onClick={() => handleConnect(provider.id)}
                    disabled={isProcessing === provider.id}
                  >
                    {isProcessing === provider.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4 mr-2" />}
                    Connect Device
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
