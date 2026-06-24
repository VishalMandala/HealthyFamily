'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import type { DoctorProfile } from '@/lib/types';

const InnerDoctorMap = dynamic(
  () => import('./InnerDoctorMap'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center bg-muted/30 rounded-xl w-full h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground font-medium animate-pulse">Loading interactive map...</p>
        </div>
      </div>
    )
  }
);

interface DoctorMapProps {
  doctors: DoctorProfile[];
  onDoctorClick?: (doctor: DoctorProfile) => void;
  height?: string;
  locatedDoctor?: any;
  userLocation?: { lat: number; lng: number } | null;
}

export function DoctorMap(props: DoctorMapProps) {
  return <InnerDoctorMap {...props} height={props.height || '100%'} />;
}
