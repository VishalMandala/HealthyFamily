'use client';

import React, { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { DoctorProfile } from '@/lib/types';

// ── Spec colors for map markers ─────────────────────────────

const SPEC_COLORS: Record<string, string> = {
  general: '#2563EB', pediatrics: '#EC4899', cardiology: '#EF4444',
  dermatology: '#F59E0B', orthopedics: '#14B8A6', gynecology: '#A855F7',
  neurology: '#6366F1', ophthalmology: '#06B6D4', ent: '#84CC16',
  other: '#64748B',
};

interface DoctorMapProps {
  doctors: DoctorProfile[];
  onDoctorClick?: (doctor: DoctorProfile) => void;
  height?: string;
  selectedDoctorId?: string;
}

/**
 * Interactive Google Maps component showing doctor locations as pins.
 * Falls back to a styled placeholder if the API key is missing.
 */
export function DoctorMap({
  doctors,
  onDoctorClick,
  height = '400px',
  selectedDoctorId,
}: DoctorMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [mapError, setMapError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!mapRef.current || doctors.length === 0) return;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setMapError(true);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const initMap = async () => {
      try {
        const maps = await loadGoogleMaps();

        if (cancelled || !mapRef.current) return;

        // Calculate center from all doctor coordinates
        const bounds = new maps.LatLngBounds();
        const validDoctors = doctors.filter((d) => d.latitude && d.longitude);

        if (validDoctors.length === 0) {
          setMapError(true);
          setLoading(false);
          return;
        }

        validDoctors.forEach((d) => {
          bounds.extend(new maps.LatLng(d.latitude!, d.longitude!));
        });

        const center = bounds.getCenter();

        // Create map
        const map = new maps.Map(mapRef.current, {
          center,
          zoom: validDoctors.length === 1 ? 15 : 12,
          mapId: 'healthyfamily-doctors-map',
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }],
            },
          ],
        });

        if (validDoctors.length > 1) {
          map.fitBounds(bounds, { top: 40, right: 40, bottom: 40, left: 40 });
        }

        mapInstanceRef.current = map;

        // Create markers
        const { AdvancedMarkerElement } = (await google.maps.importLibrary(
          'marker'
        )) as google.maps.MarkerLibrary;

        // Clear existing markers
        markersRef.current.forEach((m) => (m.map = null));
        markersRef.current = [];

        validDoctors.forEach((doctor) => {
          const color = SPEC_COLORS[doctor.specialization] || '#64748B';

          // Create custom marker element
          const pinElement = document.createElement('div');
          pinElement.innerHTML = `
            <div style="
              width: 36px;
              height: 36px;
              border-radius: 50%;
              background: ${color};
              border: 3px solid white;
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              transition: transform 0.2s;
              font-size: 14px;
              color: white;
              font-weight: bold;
            " onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'">
              ${doctor.name.charAt(0).toUpperCase()}
            </div>
          `;

          const marker = new AdvancedMarkerElement({
            map,
            position: { lat: doctor.latitude!, lng: doctor.longitude! },
            content: pinElement,
            title: doctor.name,
          });

          marker.addListener('click', () => {
            onDoctorClick?.(doctor);
          });

          markersRef.current.push(marker);
        });

        setLoading(false);
      } catch (err) {
        console.warn('Google Maps init failed:', err);
        setMapError(true);
        setLoading(false);
      }
    };

    initMap();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => (m.map = null));
      markersRef.current = [];
    };
  }, [doctors, onDoctorClick]);

  // Fallback if no API key
  if (mapError) {
    return (
      <div
        style={{ height }}
        className="bg-gradient-to-br from-primary/5 via-muted to-primary/10 flex items-center justify-center rounded-xl"
      >
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-foreground">Map View</p>
          <p className="text-xs text-muted-foreground mt-1">
            {doctors.length} doctor location{doctors.length !== 1 ? 's' : ''} available
          </p>
          <p className="text-xs text-muted-foreground mt-2 max-w-xs mx-auto">
            Add a Google Maps API key to enable interactive maps
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative" style={{ height }}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/50 backdrop-blur-sm rounded-xl z-10">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Loading map...
          </div>
        </div>
      )}
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} className="rounded-xl" />
    </div>
  );
}
