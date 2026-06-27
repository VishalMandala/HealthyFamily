'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default Leaflet icon issues in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom pulsating dot for user location
const pulseIcon = L.divIcon({
  className: 'custom-div-icon',
  html: `<div class="relative w-6 h-6">
           <div class="absolute inset-0 bg-red-500 rounded-full opacity-75 animate-ping"></div>
           <div class="absolute inset-1 bg-red-600 rounded-full border-2 border-white"></div>
         </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

interface EmergencyMapProps {
  location: { latitude: number; longitude: number } | null;
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 15, { animate: true, duration: 1 });
  }, [center, map]);
  return null;
}

export default function EmergencyMap({ location }: EmergencyMapProps) {
  // Default to a central location if not provided
  const defaultCenter: [number, number] = [37.7749, -122.4194]; // SF
  const center: [number, number] = location ? [location.latitude, location.longitude] : defaultCenter;

  return (
    <MapContainer 
      center={center} 
      zoom={15} 
      scrollWheelZoom={false}
      style={{ height: '100%', width: '100%', zIndex: 10 }}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      <MapUpdater center={center} />
      
      {location && (
        <Marker position={center} icon={pulseIcon}>
          <Popup className="font-sans font-bold">
            Live Location Tracking
          </Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
