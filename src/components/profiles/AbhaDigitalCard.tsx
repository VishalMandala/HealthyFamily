import React from 'react';
import { formatProfileName } from '@/lib/utils';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, User, Maximize2 } from 'lucide-react';
import { PatientProfile } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AbhaDigitalCardProps {
  profile: PatientProfile;
  abhaNumber: string;
}

export function AbhaDigitalCard({ profile, abhaNumber }: AbhaDigitalCardProps) {
  // Format ABHA number with hyphens: 12-3456-7890-1234
  const formattedAbha = abhaNumber.replace(/(\d{2})(\d{4})(\d{4})(\d{4})/, '$1-$2-$3-$4');
  const qrValue = `abha:${abhaNumber}`;

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-700 via-teal-600 to-emerald-900 p-5 text-white shadow-md">
      {/* Background decoration */}
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-black/20 blur-2xl" />

      {/* Header */}
      <div className="relative flex items-start justify-between mb-4 border-b border-white/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-white/20 p-2 backdrop-blur-sm">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="font-semibold leading-none tracking-tight">Ayushman Bharat Health Account</h3>
            <p className="text-xs text-emerald-100 mt-1">National Health Authority</p>
          </div>
        </div>
        <Badge variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-sm text-[10px]">
          Verified
        </Badge>
      </div>

      {/* Body */}
      <div className="relative flex items-center gap-6">
        {/* Avatar */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-20 w-20 shrink-0 border-2 border-white/30 items-center justify-center overflow-hidden rounded-lg bg-emerald-800 backdrop-blur-sm">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={formatProfileName(profile)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-10 w-10 text-emerald-300" />
            )}
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-3">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-emerald-200/80 mb-0.5">Full Name</p>
            <p className="font-semibold text-lg leading-none">{formatProfileName(profile)}</p>
          </div>
          
          <div>
            <p className="text-[10px] uppercase tracking-widest text-emerald-200/80 mb-0.5">ABHA Number</p>
            <p className="font-mono text-xl font-bold tracking-widest text-emerald-50 drop-shadow-sm">
              {formattedAbha}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-emerald-200/80">DOB</p>
              <p className="font-medium text-emerald-50">{new Date(profile.dateOfBirth).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-emerald-200/80">Gender</p>
              <p className="font-medium text-emerald-50 capitalize">{profile.gender}</p>
            </div>
          </div>
        </div>

        {/* QR Code */}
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
              <DialogTitle className="text-2xl font-bold">ABHA QR Code</DialogTitle>
              <p className="text-sm text-muted-foreground">Scan this official QR code at any ABDM registered health facility.</p>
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
