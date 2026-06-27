'use client';

import { useEffect } from 'react';
import { savePushSubscription } from '@/app/actions/push';
import { toast } from 'sonner';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function NotificationManager() {
  useEffect(() => {
    async function setupPushNotifications() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        return; // Push not supported
      }

      try {
        const registration = await navigator.serviceWorker.ready;
        
        // Ask for permission if not already granted or denied
        if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          if (permission !== 'granted') return;
        } else if (Notification.permission === 'denied') {
          return;
        }

        // Get existing subscription
        let subscription = await registration.pushManager.getSubscription();

        if (!subscription) {
          // Subscribe if not already subscribed
          const applicationServerKey = urlBase64ToUint8Array(
            process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''
          );
          
          if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
            console.warn('VAPID public key is missing. Push notifications disabled.');
            return;
          }

          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey,
          });
        }

        // Send to backend
        const subData = JSON.parse(JSON.stringify(subscription));
        await savePushSubscription(subData);
      } catch (e) {
        console.error('Failed to setup push notifications:', e);
      }
    }

    setupPushNotifications();
  }, []);

  return null;
}
