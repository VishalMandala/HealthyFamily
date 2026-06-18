'use client';

import React, { useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { MapPin } from 'lucide-react';

interface DoctorMapViewerProps {
  lat: number;
  lng: number;
  name?: string;
  address?: string;
  className?: string;
}

export function DoctorMapViewer({ lat, lng, name, address, className = '' }: DoctorMapViewerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setError('Google Maps is currently unavailable (Missing API Key).');
      return;
    }

    setOptions({
      key: apiKey,
      v: 'weekly',
    });

    const initMap = async () => {
      try {
        await importLibrary('maps');
        await importLibrary('marker');

        if (mapRef.current) {
          const position = { lat, lng };
          const map = new google.maps.Map(mapRef.current, {
            center: position,
            zoom: 14,
            mapTypeControl: false,
            streetViewControl: false,
          });

          const marker = new google.maps.Marker({
            position,
            map,
            title: name || 'Clinic Location',
          });

          if (name || address) {
            const infoWindow = new google.maps.InfoWindow({
              content: `
                <div style="padding: 4px; font-family: inherit;">
                  <h3 style="font-weight: 600; font-size: 14px; margin-bottom: 2px;">${name || 'Clinic'}</h3>
                  ${address ? `<p style="font-size: 12px; color: #666; margin: 0;">${address}</p>` : ''}
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener noreferrer" style="display: inline-block; margin-top: 8px; font-size: 12px; color: #0066cc; text-decoration: none;">Get Directions →</a>
                </div>
              `,
            });

            marker.addListener('click', () => {
              infoWindow.open(map, marker);
            });
          }
        }
      } catch (err) {
        console.error('Error loading Google Maps:', err);
        setError('Failed to load Google Maps.');
      }
    };

    initMap();
  }, [lat, lng, name, address]);

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center bg-muted/50 rounded-lg border border-dashed text-muted-foreground p-6 text-center text-sm ${className}`}>
        <MapPin className="w-8 h-8 text-muted-foreground/50 mb-2" />
        <p>{error}</p>
        {address && <p className="mt-2 text-xs font-medium">Address: {address}</p>}
      </div>
    );
  }

  return (
    <div className={`rounded-lg overflow-hidden border border-border shadow-sm ${className}`}>
      <div ref={mapRef} className="w-full h-full min-h-[250px]" />
    </div>
  );
}
