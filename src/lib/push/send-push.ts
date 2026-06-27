import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

webpush.setVapidDetails(
  'mailto:admin@healthyfamily.com',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '',
  process.env.VAPID_PRIVATE_KEY || ''
);

/**
 * Sends a web push notification to all subscribed devices for a specific user,
 * or to all users if userId is not provided.
 */
export async function sendWebPushNotification(
  payload: { title: string; body: string; data?: any },
  userId?: string
) {
  try {
    let query = supabaseAdmin.from('push_subscriptions').select('*');
    if (userId) {
      query = query.eq('user_id', userId);
    }
    
    const { data: subscriptions, error } = await query;
    if (error) {
      console.error('Error fetching push subscriptions:', error);
      return false;
    }

    if (subscriptions && subscriptions.length > 0 && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
      const pushPayload = JSON.stringify(payload);

      const pushPromises = subscriptions.map((sub) => {
        const pushSub = {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth
          }
        };
        return webpush.sendNotification(pushSub, pushPayload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            // Subscription has expired or is no longer valid, delete it
            return supabaseAdmin.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
          }
        });
      });

      await Promise.all(pushPromises);
      return true;
    }
    return false;
  } catch (err) {
    console.error('Push notification error:', err);
    return false;
  }
}
