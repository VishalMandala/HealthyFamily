'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Phone, Droplets, AlertTriangle, Pill,
  Heart, Share2, Download, QrCode, User,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useProfileStore, useMedicationStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function EmergencyPage() {
  const { profiles } = useProfileStore();
  const { getMedicationsForProfile } = useMedicationStore();
  const [selectedProfileId, setSelectedProfileId] = useState<string>('profile-1');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return <div className="animate-pulse"><div className="h-96 bg-muted rounded-xl" /></div>;

  const profile = profiles.find(p => p.id === selectedProfileId);
  if (!profile) return null;

  const meds = getMedicationsForProfile(profile.id);

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      {/* Profile selector */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {profiles.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelectedProfileId(p.id)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap touch-target',
              selectedProfileId === p.id
                ? 'bg-[#EF4444] text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            {p.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Emergency Card */}
      <Card className="overflow-hidden border-2 border-[#EF4444]/30">
        <div className="bg-[#EF4444] p-4 flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-white" />
          <div>
            <h2 className="text-lg font-bold text-white">EMERGENCY HEALTH CARD</h2>
            <p className="text-sm text-white/80">Medical information for emergencies</p>
          </div>
        </div>

        <CardContent className="p-0">
          {/* Patient Info */}
          <div className="p-5 bg-[#EF4444]/5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#EF4444]/10 flex items-center justify-center">
                <User className="w-8 h-8 text-[#EF4444]" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground">{profile.name}</h3>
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
      <p className="text-xs text-muted-foreground text-center">
        This card is for emergency reference only. Data is stored locally on your device.
      </p>
    </div>
  );
}
