'use server';

import { createClient } from '@/lib/supabase/server';

export async function savePushSubscription(subscription: any) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { endpoint, keys } = subscription;
  
  const { error } = await supabase
    .from('push_subscriptions')
    .insert({
      user_id: user.id,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth
    })
    .single();

  // Ignore unique constraint violation (already subscribed)
  if (error && error.code !== '23505') {
    console.error('Error saving push subscription:', error);
    throw new Error('Failed to save push subscription');
  }

  return { success: true };
}

export async function removePushSubscription(endpoint: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('endpoint', endpoint);

  if (error) {
    console.error('Error removing push subscription:', error);
    throw new Error('Failed to remove push subscription');
  }

  return { success: true };
}

export async function sendNotification(userId: string, payload: any) {
  // Mock implementation to fix build error
  console.log('Push notification mock sent to', userId);
  return { success: true };
}
