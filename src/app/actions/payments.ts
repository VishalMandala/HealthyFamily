'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function getPaymentDetails(appointmentId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase
    .from('appointments')
    .select('id, title, doctor_name, amount, payment_status, date_time')
    .eq('id', appointmentId)
    .single();

  if (error || !data) {
    throw new Error('Appointment not found');
  }

  return { success: true, details: data };
}

export async function processMockPayment(appointmentId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  // Simulate payment processing delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  const paymentId = 'mock_txn_' + Math.random().toString(36).substring(7);

  const { error } = await supabase
    .from('appointments')
    .update({ 
      payment_status: 'paid',
      payment_method: 'credit_card',
      payment_id: paymentId
    })
    .eq('id', appointmentId);

  if (error) {
    return { success: false, error: 'Payment processing failed' };
  }

  revalidatePath('/appointments');
  revalidatePath('/telemedicine');
  
  return { success: true, paymentId };
}
