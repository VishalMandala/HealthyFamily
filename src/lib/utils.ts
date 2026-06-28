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

export function checkPasswordStrength(password: string) {
  const criteria = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "At least 1 uppercase letter", met: /[A-Z]/.test(password) },
    { label: "At least 1 lowercase letter", met: /[a-z]/.test(password) },
    { label: "At least 1 special character", met: /[!@#$%^&*(),.?":{}|<>\-_+=\/\\\[\]~`]/.test(password) },
    { label: "No spaces allowed", met: password.length > 0 && !/\s/.test(password) }
  ];

  const score = criteria.filter((c) => c.met).length;
  const isStrong = score === 5;
  const unmetCriteria = criteria.filter(c => !c.met).map(c => c.label);

  let strengthLabel = "Weak";
  if (score === 5) strengthLabel = "Strong";
  else if (score >= 3) strengthLabel = "Good";
  else if (score >= 2) strengthLabel = "Fair";

  return { score, isStrong, strengthLabel, unmetCriteria, criteria };
}
