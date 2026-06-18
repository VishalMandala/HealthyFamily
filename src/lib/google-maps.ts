// ============================================================
// HealthyFamily — Google Maps Utilities
// ============================================================

import { Loader } from '@googlemaps/js-api-loader';

let loaderInstance: Loader | null = null;

/**
 * Gets or creates a singleton Google Maps API loader.
 */
function getLoader(): Loader {
  if (!loaderInstance) {
    loaderInstance = new Loader({
      apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
      version: 'weekly',
      libraries: ['places', 'geocoding', 'marker'],
    });
  }
  return loaderInstance;
}

/**
 * Loads the Google Maps core library. Returns the `google.maps` namespace.
 */
export async function loadGoogleMaps(): Promise<typeof google.maps> {
  const loader = getLoader();
  await (loader as any).importLibrary('maps');
  return window.google.maps;
}

/**
 * Geocodes an address string into lat/lng coordinates.
 */
export async function geocodeAddress(
  address: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const maps = await loadGoogleMaps();
    const geocoder = new maps.Geocoder();
    const result = await geocoder.geocode({ address });

    if (result.results.length > 0) {
      const location = result.results[0].geometry.location;
      return { lat: location.lat(), lng: location.lng() };
    }
    return null;
  } catch {
    console.warn('Geocoding failed for address:', address);
    return null;
  }
}

/**
 * Formats a DoctorAddress into a single-line string for geocoding or display.
 */
export function formatAddress(address: {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}): string {
  return [address.line1, address.line2, address.city, address.state, address.postalCode, address.country]
    .filter(Boolean)
    .join(', ');
}

/**
 * Builds a Google Maps directions URL.
 * Opens in Google Maps (app on mobile, web on desktop).
 */
export function getDirectionsUrl(
  lat: number,
  lng: number,
  label?: string
): string {
  const destination = label
    ? encodeURIComponent(label)
    : `${lat},${lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}&destination_place_id=`;
}

/**
 * Builds a Google Maps embed URL for a static iframe.
 */
export function getMapEmbedUrl(lat: number, lng: number, zoom = 15): string {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  return `https://www.google.com/maps/embed/v1/view?key=${apiKey}&center=${lat},${lng}&zoom=${zoom}`;
}

/**
 * Calculates the distance between two coordinates in km (Haversine formula).
 */
export function distanceBetween(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
