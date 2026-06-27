'use server';

import { createClient } from '@supabase/supabase-js';
import { sendWebPushNotification } from '@/lib/push/send-push';

// Using the service role key to bypass RLS for administrative actions
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getPlatformBroadcasts() {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*')
    .is('family_id', null)
    .order('timestamp', { ascending: false });

  if (error) {
    console.error('Error fetching platform broadcasts:', error);
    throw new Error('Failed to fetch platform broadcasts');
  }

  return data;
}

export async function createPlatformBroadcast(broadcastData: any) {
  // 1. Save broadcast to DB
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .insert([{
      ...broadcastData,
      // explicitly omit family_id so it stays NULL
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating platform broadcast:', error);
    throw new Error('Failed to create platform broadcast');
  }

  // 2. Send Web Push to all subscribed users
  try {
    await sendWebPushNotification({
      title: broadcastData.title,
      body: broadcastData.message,
      data: { url: '/dashboard' }
    });
  } catch (err) {
    console.error('Push notification error:', err);
    // don't throw, we still successfully created the broadcast
  }

  return data;
}

export async function deletePlatformBroadcast(id: string) {
  const { error } = await supabaseAdmin
    .from('notifications')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting platform broadcast:', error);
    throw new Error('Failed to delete platform broadcast');
  }

  return { success: true };
}
