import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import webpush from 'web-push';

// Configure Web Push with VAPID keys
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:admin@healthyfamily.com',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '',
  process.env.VAPID_PRIVATE_KEY || ''
);

export async function POST(req: Request) {
  try {
    const supabaseServer = await createServerClient();
    const { data: { user } } = await supabaseServer.auth.getUser();

    // Ensure the sender is authenticated
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { targetUserId, familyId, pharmacyId, title, body, url } = await req.json();

    if ((!targetUserId && !familyId && !pharmacyId) || !title || !body) {
      return NextResponse.json({ error: 'Missing targetUserId/familyId/pharmacyId, title, or body' }, { status: 400 });
    }

    // Use service role to fetch subscriptions of the target user, since RLS prevents normal users from reading other's subscriptions
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    let userIds: string[] = [];

    if (targetUserId) {
      userIds.push(targetUserId);
    } else if (familyId) {
      // Find all users in the family
      const { data: familyUsers, error: fError } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('family_id', familyId);
      
      if (!fError && familyUsers) {
        userIds = familyUsers.map(u => u.id);
      }
    } else if (pharmacyId) {
      // Find all staff for the pharmacy
      const { data: staff, error: sError } = await supabaseAdmin
        .from('pharmacy_staff')
        .select('user_id')
        .eq('pharmacy_id', pharmacyId);
        
      if (!sError && staff) {
        userIds = staff.map(s => s.user_id);
      }
    }

    if (userIds.length === 0) {
      return NextResponse.json({ success: true, message: 'No target users found' });
    }

    const { data: subscriptions, error } = await supabaseAdmin
      .from('push_subscriptions')
      .select('*')
      .in('user_id', userIds);

    if (error) {
      console.error('Failed to fetch subscriptions:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ success: true, message: 'No subscriptions found for user' });
    }

    const payload = JSON.stringify({
      title,
      body,
      data: { url: url || '/' }
    });

    // Send notifications to all of the user's registered devices
    const sendPromises = subscriptions.map(async (sub) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        }
      };

      try {
        await webpush.sendNotification(pushSubscription, payload);
      } catch (err: any) {
        // If subscription is invalid/expired (status 410 or 404), remove it from DB to clean up
        if (err.statusCode === 410 || err.statusCode === 404) {
          await supabaseAdmin.from('push_subscriptions').delete().eq('id', sub.id);
        } else {
          console.error('Failed to send push to endpoint:', sub.endpoint, err);
        }
      }
    });

    await Promise.all(sendPromises);

    return NextResponse.json({ success: true, sentCount: subscriptions.length });
  } catch (err: any) {
    console.error('Push notification error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
