import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncAppointmentToGoogleCalendar } from '@/lib/google-calendar';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Attempt to extract the provider token from the session
    const providerToken = session.provider_token;

    if (!providerToken) {
      return NextResponse.json(
        { error: 'Google Calendar access token not found. Please sign out and sign back in with Google.' },
        { status: 403 }
      );
    }

    const appointmentData = await request.json();

    if (!appointmentData.title || !appointmentData.startTime || !appointmentData.endTime) {
      return NextResponse.json({ error: 'Missing required appointment fields' }, { status: 400 });
    }

    // Call the existing utility function
    const eventId = await syncAppointmentToGoogleCalendar(providerToken, {
      title: appointmentData.title,
      description: appointmentData.description || 'Scheduled via HealthyFamily',
      location: appointmentData.location,
      startTime: appointmentData.startTime,
      endTime: appointmentData.endTime,
    });

    return NextResponse.json({ success: true, googleCalendarEventId: eventId });
  } catch (error: any) {
    console.error('Error syncing to Google Calendar:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
