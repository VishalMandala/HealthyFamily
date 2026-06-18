'use client';

import React, { useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

interface LocationPickerProps {
  defaultLat?: number;
  defaultLng?: number;
  onLocationSelect: (lat: number, lng: number) => void;
  className?: string;
}

export function LocationPicker({ defaultLat = 20.5937, defaultLng = 78.9629, onLocationSelect, className = '' }: LocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [marker, setMarker] = useState<google.maps.Marker | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setError('Google Maps API Key is missing. Please configure NEXT_PUBLIC_GOOGLE_MAPS_API_KEY.');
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
        
        if (mapRef.current && !map) {
          const initialPosition = { lat: defaultLat, lng: defaultLng };
          const newMap = new google.maps.Map(mapRef.current, {
            center: initialPosition,
            zoom: 5,
            mapTypeControl: false,
            streetViewControl: false,
          });

          const newMarker = new google.maps.Marker({
            position: initialPosition,
            map: newMap,
            draggable: true,
          });

          // Update when marker is dragged
          newMarker.addListener('dragend', () => {
            const position = newMarker.getPosition();
            if (position) {
              onLocationSelect(position.lat(), position.lng());
            }
          });

          // Update when map is clicked
          newMap.addListener('click', (e: google.maps.MapMouseEvent) => {
            if (e.latLng) {
              newMarker.setPosition(e.latLng);
              onLocationSelect(e.latLng.lat(), e.latLng.lng());
            }
          });

          setMap(newMap);
          setMarker(newMarker);
        }
      } catch (err) {
        console.error('Error loading Google Maps:', err);
        setError('Failed to load Google Maps.');
      }
    };

    initMap();
  }, [mapRef, defaultLat, defaultLng, map, onLocationSelect]);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-muted/50 rounded-lg border border-dashed text-muted-foreground p-6 text-center text-sm ${className}`}>
        {error}
      </div>
    );
  }

  return (
    <div className={`relative rounded-lg overflow-hidden border border-border shadow-sm ${className}`}>
      <div ref={mapRef} className="w-full h-full min-h-[300px]" />
      <div className="absolute bottom-2 left-2 right-2 bg-background/90 backdrop-blur text-xs p-2 rounded shadow text-center font-medium">
        Drag the pin or tap the map to set your clinic's location.
      </div>
    </div>
  );
}
