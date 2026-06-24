'use client';

import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { DoctorProfile } from '@/lib/types';

const SPEC_COLORS: Record<string, string> = {
  general: '#2563EB', pediatrics: '#EC4899', cardiology: '#EF4444',
  dermatology: '#F59E0B', orthopedics: '#14B8A6', gynecology: '#A855F7',
  neurology: '#6366F1', ophthalmology: '#06B6D4', ent: '#84CC16',
  other: '#64748B',
};

// Fix default icon path issues with webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface InnerDoctorMapProps {
  doctors: any[];
  onDoctorClick?: (doctor: any) => void;
  height: string;
  locatedDoctor?: any;
  userLocation?: { lat: number; lng: number } | null;
}

function MapController({ locatedDoctor, userLocation }: { locatedDoctor?: any, userLocation?: { lat: number, lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (locatedDoctor && locatedDoctor.latitude && locatedDoctor.longitude) {
      map.flyTo([locatedDoctor.latitude, locatedDoctor.longitude], 15, { duration: 1.5 });
    }
  }, [locatedDoctor, map]);

  useEffect(() => {
    if (userLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], 12, { duration: 1.5 });
    }
  }, [userLocation, map]);

  return null;
}

export default function InnerDoctorMap({ doctors, onDoctorClick, height, locatedDoctor, userLocation }: InnerDoctorMapProps) {
  const validDoctors = doctors.filter((d) => d.latitude && d.longitude);

  if (validDoctors.length === 0 && !userLocation) {
    return (
      <div style={{ height }} className="bg-gradient-to-br from-primary/5 via-muted to-primary/10 flex items-center justify-center rounded-xl">
        <div className="text-center">
          <p className="text-sm font-semibold text-foreground">Map View</p>
          <p className="text-xs text-muted-foreground mt-1">No doctor locations available to map.</p>
        </div>
      </div>
    );
  }

  // Calculate center of all doctors or use user location
  let centerLat = 20.5937; // Default India
  let centerLng = 78.9629;
  
  if (userLocation) {
    centerLat = userLocation.lat;
    centerLng = userLocation.lng;
  } else if (validDoctors.length > 0) {
    const lats = validDoctors.map(d => d.latitude!);
    const lngs = validDoctors.map(d => d.longitude!);
    centerLat = lats.reduce((a, b) => a + b, 0) / lats.length;
    centerLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;
  }

  const createCustomIcon = (doctor: any) => {
    const isReg = doctor.isRegistered !== false; // true or undefined is registered
    const color = isReg ? (SPEC_COLORS[doctor.specialization?.toLowerCase()] || '#2563EB') : '#94A3B8'; // Gray for unregistered
    const initial = doctor.name.charAt(0).toUpperCase();

    return L.divIcon({
      className: 'custom-leaflet-marker',
      html: `<div style="
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: ${color};
        border: ${isReg ? '2px solid white' : '2px solid #E2E8F0'};
        box-shadow: ${isReg ? '0 0 10px rgba(37,99,235,0.5), 0 2px 5px rgba(0,0,0,0.3)' : '0 2px 5px rgba(0,0,0,0.1)'};
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 14px;
        transition: transform 0.2s;
      ">${initial}</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  };

  return (
    <div style={{ height, width: '100%' }} className="rounded-xl overflow-hidden relative z-0">
      <MapContainer 
        center={[centerLat, centerLng]} 
        zoom={validDoctors.length === 1 ? 14 : 11} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <MapController locatedDoctor={locatedDoctor} />
        <TileLayer
          attribution='&copy; Google Maps'
          url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
        />
        {validDoctors.map((doctor) => (
          <Marker 
            key={doctor.id} 
            position={[doctor.latitude!, doctor.longitude!]}
            icon={createCustomIcon(doctor)}
            eventHandlers={{
              click: () => onDoctorClick?.(doctor),
            }}
          >
            <Popup>
              <div className="font-sans min-w-[150px]">
                <p className="font-bold text-sm m-0 flex items-center gap-1">
                  {doctor.name} {doctor.isRegistered !== false && <span className="text-[#22C55E] text-xs">✓</span>}
                </p>
                <p className="text-xs text-muted-foreground m-0 mt-0.5 capitalize">{doctor.specialization || 'Clinic'}</p>
                {doctor.address ? (
                  <p className="text-xs text-muted-foreground m-0 mt-1 leading-tight">{doctor.address}</p>
                ) : (
                  <p className="text-xs text-muted-foreground m-0 mt-1">{doctor.city}, {doctor.state}</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
