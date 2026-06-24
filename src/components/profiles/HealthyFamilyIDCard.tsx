import React, { useState } from 'react';
import { formatProfileName } from '@/lib/utils';
import { QRCodeSVG } from 'qrcode.react';
import { HeartPulse, User, Maximize2 } from 'lucide-react';
import { PatientProfile } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { differenceInYears } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface HealthyFamilyIDCardProps {
  profile: PatientProfile;
}

export function HealthyFamilyIDCard({ profile }: HealthyFamilyIDCardProps) {
  const age = differenceInYears(new Date(), new Date(profile.dateOfBirth));
  const qrValue = JSON.stringify({
    id: profile.id,
    name: formatProfileName(profile),
    blood: profile.bloodGroup,
    dob: profile.dateOfBirth,
    gender: profile.gender
  });

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-indigo-900 p-5 text-white shadow-md">
      {/* Background decoration */}
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-black/20 blur-2xl" />

      {/* Header */}
      <div className="relative flex items-start justify-between mb-4 border-b border-white/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-white/20 p-2 backdrop-blur-sm">
            <HeartPulse className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="font-semibold leading-none tracking-tight">HealthyFamily ID</h3>
            <p className="text-xs text-indigo-100 mt-1">Universal Health Passport</p>
          </div>
        </div>
        <Badge variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-sm text-[10px]">
          Active
        </Badge>
      </div>

      {/* Body */}
      <div className="relative flex items-center gap-6">
        {/* Avatar */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-20 w-20 shrink-0 border-2 border-white/30 items-center justify-center overflow-hidden rounded-lg bg-indigo-800 backdrop-blur-sm">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={formatProfileName(profile)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-10 w-10 text-indigo-300" />
            )}
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-3">
          <div>
            <p className="font-semibold text-xl leading-none">{formatProfileName(profile)}</p>
            <p className="text-xs text-indigo-200 mt-1">ID: {profile.id.split('-')[0].toUpperCase()}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-indigo-200/80">Age</p>
              <p className="font-medium text-indigo-50">{age} yrs</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-indigo-200/80">Gender</p>
              <p className="font-medium text-indigo-50 capitalize">{profile.gender}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-indigo-200/80">Blood</p>
              <p className="font-medium text-red-200 font-bold">{profile.bloodGroup}</p>
            </div>
          </div>
        </div>

        {/* QR Code with Dialog */}
        <Dialog>
          <DialogTrigger className="shrink-0 relative group cursor-pointer rounded-lg bg-white p-2 shadow-inner hover:scale-105 transition-transform duration-200">
            <QRCodeSVG 
              value={qrValue} 
              size={80} 
              level="L"
              className="rounded-sm"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
              <Maximize2 className="w-6 h-6 text-white" />
            </div>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md flex flex-col items-center justify-center p-8">
            <DialogHeader className="w-full text-center">
              <DialogTitle className="text-2xl font-bold">{formatProfileName(profile)}'s Health Passport</DialogTitle>
              <p className="text-sm text-muted-foreground">Scan this QR code at any partner clinic to instantly share records.</p>
            </DialogHeader>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-border/50 mt-4">
              <QRCodeSVG 
                value={qrValue} 
                size={256} 
                level="L"
              />
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
