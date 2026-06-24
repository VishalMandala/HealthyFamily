import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { PatientProfile } from "./types"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatProfileName(profile: PatientProfile): string {
  if (!profile) return '';
  return [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ');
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
