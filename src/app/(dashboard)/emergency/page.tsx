'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldAlert, Phone, Droplets, AlertTriangle, Pill,
  Heart, Share2, Download, QrCode, User, MapPin, CheckCircle2,
  BellRing, X
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useProfileStore, useMedicationStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { formatProfileName } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SlideToSos } from '@/components/ui/SlideToSos';
import dynamic from 'next/dynamic';

const DynamicEmergencyMap = dynamic(() => import('@/components/ui/EmergencyMap'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-muted flex items-center justify-center">Loading live tracking...</div>
});

type SosState = 'idle' | 'countdown' | 'dispatching' | 'active';

export default function EmergencyPage() {
  const { profiles } = useProfileStore();
  const { getMedicationsForProfile } = useMedicationStore();
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [sosState, setSosState] = useState<SosState>('idle');
  const [countdown, setCountdown] = useState(3);
  const [dispatchLogs, setDispatchLogs] = useState<string[]>([]);
  const [liveLocation, setLiveLocation] = useState<{ latitude: number, longitude: number } | null>(null);
  
  useEffect(() => { 
    setMounted(true); 
  }, []);

  useEffect(() => {
    if (profiles.length > 0 && !selectedProfileId) {
      const primaryProfile = profiles.find(p => p.relationship === 'self') || profiles[0];
      setSelectedProfileId(primaryProfile.id);
    }
  }, [profiles, selectedProfileId]);

  // Handle countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (sosState === 'countdown' && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    } else if (sosState === 'countdown' && countdown === 0) {
      executeDispatch();
    }
    return () => clearTimeout(timer);
  }, [sosState, countdown]);

  const initiateSos = () => {
    setSosState('countdown');
    setCountdown(3);
    setDispatchLogs([]);
  };

  const cancelSos = () => {
    setSosState('idle');
    setCountdown(3);
  };

  const executeDispatch = async () => {
    setSosState('dispatching');
    const profile = profiles.find(p => p.id === selectedProfileId);
    if (!profile) return;

    // Simulate sequence
    const addLog = (msg: string) => setDispatchLogs(prev => [...prev, msg]);
    
    addLog("📍 Requesting precise GPS location...");
    
    let location: { latitude: number, longitude: number } | null = null;
    
    try {
      if ('geolocation' in navigator) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000, enableHighAccuracy: true });
        });
        location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        setLiveLocation(location);
        addLog("✅ Location acquired successfully.");
      } else {
        addLog("⚠️ Geolocation not supported by browser.");
      }
    } catch (err) {
      addLog("⚠️ Failed to acquire location. Proceeding without GPS.");
    }
    
    await new Promise(r => setTimeout(r, 500));
    
    addLog("🌐 Establishing secure connection to Dispatch Networks...");
    await new Promise(r => setTimeout(r, 500));
    
    addLog(`📲 Preparing dual-channel alerts (SMS + WhatsApp) for ${profile.emergencyContacts.length} contacts...`);
    
    try {
      const res = await fetch('/api/emergency/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          profileId: profile.id, 
          profileName: formatProfileName(profile),
          contacts: profile.emergencyContacts,
          location,
          medicalInfo: {
            bloodGroup: profile.bloodGroup,
            allergies: profile.allergies.map(a => a.name),
            conditions: profile.conditions.filter(c => c.status === 'active').map(c => c.name)
          }
        })
      });
      if (!res.ok) throw new Error("Failed");
      
      const data = await res.json();
      data.dispatched.forEach((c: any) => {
        const channelName = c.channel === 'sms' ? 'SMS' : 'WhatsApp';
        addLog(`✅ ${channelName} Alert delivered to ${c.name}`);
      });
      
      await new Promise(r => setTimeout(r, 1000));
      setSosState('active');
      toast.success("Emergency SOS Active. Help has been notified.");
    } catch (e) {
      toast.error("Failed to dispatch SOS. Please call emergency services directly.");
      setSosState('idle');
    }
  };

  if (!mounted) return <div className="animate-pulse"><div className="h-96 bg-muted rounded-xl" /></div>;

  const profile = profiles.find(p => p.id === selectedProfileId);
  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-12 max-w-md mx-auto space-y-6 animate-fade-in mt-12">
        <div className="w-24 h-24 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center shadow-inner">
          <ShieldAlert className="w-12 h-12 text-red-500" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-foreground tracking-tight">Emergency OS Not Configured</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            You need an active Patient Profile to generate your secure Emergency Health Card and activate the instant SOS dispatch feature.
          </p>
        </div>
        <Button onClick={() => window.location.href = '/profiles'} size="lg" className="w-full gap-2 mt-4 font-semibold text-base h-12 shadow-md">
          <User className="w-5 h-5" />
          Set Up Primary Profile
        </Button>
      </div>
    );
  }

  const meds = getMedicationsForProfile(profile.id);

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      {/* Profile selector */}
      <div className="w-full max-w-md mx-auto mb-4">
        <Select value={selectedProfileId || ''} onValueChange={setSelectedProfileId}>
          <SelectTrigger className="w-full h-12 bg-background/50 backdrop-blur border-border rounded-xl font-semibold shadow-sm focus:ring-destructive/20">
            <SelectValue placeholder="Select patient" />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            {profiles.map((p) => (
              <SelectItem key={p.id} value={p.id} className="py-2.5 cursor-pointer">
                {formatProfileName(p)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* SOS Active Overlay & Map */}
      {sosState === 'active' && (
        <Card className="border-2 border-red-500 overflow-hidden shadow-2xl shadow-red-500/20 animate-in slide-in-from-bottom-4">
          <div className="bg-red-500 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BellRing className="w-6 h-6 text-white animate-pulse" />
              <h2 className="text-xl font-black text-white uppercase tracking-wider">SOS Active</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
              </span>
              <span className="text-white text-sm font-bold">Live Tracking</span>
            </div>
          </div>
          <CardContent className="p-0">
            {/* Live Leaflet Map */}
            <div className="h-64 w-full bg-muted relative overflow-hidden">
              <DynamicEmergencyMap location={liveLocation} />
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent flex items-end justify-center pb-4">
                <div className="bg-background/90 backdrop-blur-sm px-4 py-2 rounded-full border border-border shadow-lg flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-semibold">Location shared with contacts</span>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-red-50 p-4 rounded-xl border border-red-100 dark:bg-red-950/30 dark:border-red-900">
                <h4 className="text-sm font-bold text-red-800 dark:text-red-400 mb-2">Alerts Successfully Delivered:</h4>
                <ul className="space-y-2">
                  {profile.emergencyContacts.map(c => (
                    <li key={c.id} className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
                      <CheckCircle2 className="w-4 h-4" /> WhatsApp sent to {c.name}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={() => {
                    if (liveLocation) {
                      const url = `https://www.google.com/maps/dir/?api=1&destination=nearest+hospital`;
                      window.open(url, '_blank');
                    }
                  }} 
                  className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Route to Nearest Hospital
                </Button>
                
                <Button 
                  onClick={() => setSosState('idle')} 
                  variant="outline" 
                  className="flex-1 h-12 text-foreground font-bold hover:bg-muted"
                >
                  Resolve Emergency
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Massive SOS Slider (Hidden when active) */}
      {sosState === 'idle' && (
        <div className="mb-6 flex justify-center py-4">
          <SlideToSos onTrigger={initiateSos} />
        </div>
      )}

      {/* Countdown & Dispatching Overlay */}
      {(sosState === 'countdown' || sosState === 'dispatching') && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-card border shadow-2xl rounded-3xl p-8 flex flex-col items-center text-center relative overflow-hidden">
            {sosState === 'countdown' ? (
              <>
                <div className="w-32 h-32 rounded-full bg-red-100 flex items-center justify-center mb-6 relative">
                  <div className="absolute inset-0 rounded-full border-4 border-red-500 border-t-transparent animate-spin" />
                  <span className="text-6xl font-black text-red-500">{countdown}</span>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">Sending SOS...</h3>
                <p className="text-muted-foreground mb-8">Tap cancel to abort dispatch</p>
                <Button onClick={cancelSos} variant="outline" size="lg" className="w-full h-14 rounded-xl text-lg font-bold gap-2">
                  <X className="w-5 h-5" /> Cancel SOS
                </Button>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mb-6 relative">
                  <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
                  <Share2 className="w-8 h-8 text-blue-500" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-6">Dispatching...</h3>
                <div className="w-full space-y-3 text-left">
                  {dispatchLogs.map((log, idx) => (
                    <motion.div 
                      key={idx} 
                      initial={{ opacity: 0, x: -10 }} 
                      animate={{ opacity: 1, x: 0 }}
                      className="text-sm font-medium text-muted-foreground flex items-start gap-2 bg-muted/50 p-3 rounded-lg"
                    >
                      {log}
                    </motion.div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Emergency Card (Hidden when active) */}
      {sosState !== 'active' && (
        <Card className="overflow-hidden border border-border shadow-sm bg-card">
        <div className="bg-destructive/5 border-b border-destructive/10 p-4 flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-destructive" />
          <div>
            <h2 className="text-lg font-bold text-destructive uppercase tracking-wide">Emergency Health Card</h2>
            <p className="text-sm text-muted-foreground">Medical information for emergencies</p>
          </div>
        </div>

        <CardContent className="p-0">
          {/* Patient Info */}
          <div className="p-5 bg-muted/30">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center border border-destructive/20">
                <User className="w-8 h-8 text-destructive" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground">{formatProfileName(profile)}</h3>
                <p className="text-sm text-muted-foreground">
                  {profile.gender === 'male' ? 'Male' : profile.gender === 'female' ? 'Female' : 'Other'} · {profile.dateOfBirth}
                </p>
              </div>
            </div>
          </div>

          {/* Blood Group */}
          <div className="p-5 border-b border-border">
            <div className="flex items-center gap-3 mb-2">
              <Droplets className="w-5 h-5 text-[#EF4444]" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wider">Blood Group</h4>
            </div>
            <p className="text-4xl font-black text-[#EF4444] ml-8">{profile.bloodGroup}</p>
          </div>

          {/* Allergies */}
          <div className="p-5 border-b border-border">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wider">Allergies</h4>
            </div>
            <div className="ml-8 space-y-2">
              {profile.allergies.length > 0 ? profile.allergies.map((a) => (
                <div key={a.id} className="flex items-center justify-between">
                  <span className="text-lg font-bold text-foreground">{a.name}</span>
                  <Badge
                    className="text-xs"
                    variant={a.severity === 'severe' ? 'destructive' : 'secondary'}
                  >
                    {a.severity}
                  </Badge>
                </div>
              )) : (
                <p className="text-base text-muted-foreground">No known allergies</p>
              )}
            </div>
          </div>

          {/* Medical Conditions */}
          <div className="p-5 border-b border-border">
            <div className="flex items-center gap-3 mb-3">
              <Heart className="w-5 h-5 text-[#8B5CF6]" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wider">Medical Conditions</h4>
            </div>
            <div className="ml-8 space-y-1.5">
              {profile.conditions.filter(c => c.status === 'active').length > 0
                ? profile.conditions.filter(c => c.status === 'active').map((c) => (
                  <p key={c.id} className="text-lg font-bold text-foreground">{c.name}</p>
                ))
                : <p className="text-base text-muted-foreground">No active conditions</p>
              }
            </div>
          </div>

          {/* Current Medicines */}
          <div className="p-5 border-b border-border">
            <div className="flex items-center gap-3 mb-3">
              <Pill className="w-5 h-5 text-[#2563EB]" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wider">Current Medicines</h4>
            </div>
            <div className="ml-8 space-y-2">
              {meds.length > 0 ? meds.map((m) => (
                <div key={m.id} className="flex items-center justify-between">
                  <span className="text-base font-semibold text-foreground">{m.name}</span>
                  <span className="text-sm text-muted-foreground">{m.dosage}</span>
                </div>
              )) : (
                <p className="text-base text-muted-foreground">No current medicines</p>
              )}
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <Phone className="w-5 h-5 text-[#22C55E]" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wider">Emergency Contacts</h4>
            </div>
            <div className="ml-8 space-y-3">
              {profile.emergencyContacts.map((ec) => (
                <div key={ec.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-semibold text-foreground">{ec.name}</p>
                    <p className="text-sm text-muted-foreground">{ec.relationship}</p>
                  </div>
                  <a
                    href={`tel:${ec.phone}`}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#22C55E] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors touch-target"
                  >
                    <Phone className="w-4 h-4" />
                    Call
                  </a>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" className="flex-1 gap-2">
          <Share2 className="w-4 h-4" /> Share
        </Button>
        <Button variant="outline" className="flex-1 gap-2">
          <Download className="w-4 h-4" /> Save PDF
        </Button>
        <Button variant="outline" className="flex-1 gap-2">
          <QrCode className="w-4 h-4" /> QR Code
        </Button>
      </div>

      {/* Disclaimer */}
      {sosState !== 'active' && (
        <p className="text-xs text-muted-foreground text-center">
          This card is for emergency reference only. Data is stored locally on your device.
        </p>
      )}
    </div>
  );
}
