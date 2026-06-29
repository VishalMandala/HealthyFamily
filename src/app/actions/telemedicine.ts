'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function getTelemedicineAppointments() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('appointments')
    .select(`
      id,
      title,
      doctor_name,
      hospital,
      type,
      status,
      date_time,
      end_time,
      notes,
      payment_status,
      amount
    `)
    .eq('type', 'virtual')
    .order('date_time', { ascending: true });

  if (error) {
    console.error('Error fetching telemedicine appointments:', error);
    throw new Error('Failed to fetch appointments');
  }

  return data;
}

export async function bookVirtualAppointment({
  profileId,
  doctorId,
  doctorName,
  dateTime,
  endTime,
  reason,
  paymentStatus = 'pending',
  paymentMethod,
  paymentId,
  amount
}: {
  profileId: string;
  doctorId: string;
  doctorName: string;
  dateTime: string;
  endTime: string;
  reason: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paymentId?: string;
  amount?: number;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  const newAppointment = {
    profile_id: profileId,
    platform_doctor_id: doctorId,
    doctor_id: doctorId,
    title: `Virtual Consultation with ${doctorName}`,
    doctor_name: doctorName,
    type: 'virtual',
    status: 'scheduled',
    date_time: dateTime,
    end_time: endTime,
    notes: reason,
    payment_status: paymentStatus,
    payment_method: paymentMethod,
    payment_id: paymentId,
    amount: amount
  };

  const { data, error } = await supabase
    .from('appointments')
    .insert([newAppointment])
    .select()
    .single();

  if (error) {
    console.error('Error booking appointment:', error);
    throw new Error('Failed to book appointment');
  }

  // Set the meeting link to be our internal telemedicine room
  const meetingLink = `/telemedicine/${data.id}`;
  
  await supabase
    .from('appointments')
    .update({ meeting_link: meetingLink })
    .eq('id', data.id);

  revalidatePath('/telemedicine');
  return { ...data, meeting_link: meetingLink };
}
