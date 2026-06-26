import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { PatientProfile } from "./types"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatProfileName(profile: any): string {
  if (!profile) return '';
  const first = profile.firstName || profile.first_name || (profile.name ? profile.name.split(' ')[0] : '');
  const middle = profile.middleName || profile.middle_name || '';
  const last = profile.lastName || profile.last_name || (profile.name && profile.name.includes(' ') ? profile.name.substring(profile.name.indexOf(' ') + 1) : '');
  
  const name = [first, middle, last].filter(Boolean).join(' ');
  return name || profile.id || 'Unknown Patient';
}

export function generateGoogleCalendarUrl(event: {
  title: string;
  details?: string;
  location?: string;
  startDate: Date;
  endDate: Date;
}) {
  const formatGoogleDate = (date: Date) => {
    return date.toISOString().replace(/-|:|\.\d\d\d/g, '');
  };

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${formatGoogleDate(event.startDate)}/${formatGoogleDate(event.endDate)}`,
    details: event.details || '',
    location: event.location || '',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
