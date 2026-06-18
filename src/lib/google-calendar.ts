export async function syncAppointmentToGoogleCalendar(
  providerToken: string,
  appointment: {
    title: string;
    description: string;
    startTime: string;
    endTime: string;
    location?: string;
  }
) {
  const event = {
    summary: appointment.title,
    description: appointment.description,
    location: appointment.location,
    start: {
      dateTime: appointment.startTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    end: {
      dateTime: appointment.endTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  };

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${providerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to sync with Google Calendar');
  }

  const data = await response.json();
  return data.id; // Returns the Google Calendar Event ID
}
