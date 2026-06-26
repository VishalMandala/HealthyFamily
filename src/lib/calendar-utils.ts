export function generateIcsFile(appointment: {
  title: string;
  description: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  location?: string;
}): string {
  const formatIcsDate = (isoString: string) => {
    return new Date(isoString).toISOString().replace(/-|:|\.\d\d\d/g, '');
  };

  const dtStart = formatIcsDate(appointment.startTime);
  const dtEnd = formatIcsDate(appointment.endTime);
  const dtStamp = formatIcsDate(new Date().toISOString());
  const uid = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}@healthyfamily.app`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HealthyFamily//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${appointment.title}`,
    `DESCRIPTION:${appointment.description.replace(/\n/g, '\\n')}`,
  ];

  if (appointment.location) {
    icsLines.push(`LOCATION:${appointment.location}`);
  }

  icsLines.push('END:VEVENT');
  icsLines.push('END:VCALENDAR');

  return icsLines.join('\r\n');
}

export function downloadIcs(appointment: Parameters<typeof generateIcsFile>[0], filename: string = 'appointment.ics') {
  const icsContent = generateIcsFile(appointment);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
