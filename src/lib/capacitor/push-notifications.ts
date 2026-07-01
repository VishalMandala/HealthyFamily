/**
 * Push Notifications for Native Platforms
 * 
 * On native (Android/iOS): Uses @capacitor/push-notifications with
 * Firebase Cloud Messaging (FCM) for Android.
 * 
 * On web/PWA: Falls back to the existing Web Push (VAPID) implementation
 * already in the app (via the service worker + web-push).
 * 
 * This module handles:
 * - Permission request
 * - FCM token registration
 * - Notification event listeners (received, tapped)
 */

import { PushNotifications } from '@capacitor/push-notifications';
import { isNativePlatform, isPluginAvailable } from './index';

export interface PushNotificationToken {
  value: string;
  platform: 'fcm' | 'apns' | 'web-push';
}

/**
 * Request push notification permission and register for notifications.
 * Returns the device token (FCM on Android, APNS on iOS, null on web).
 * 
 * On web, returns null — the existing VAPID-based web push handles web notifications.
 */
export async function registerPushNotifications(): Promise<PushNotificationToken | null> {
  if (!isNativePlatform() || !isPluginAvailable('PushNotifications')) {
    // Web push is handled by the existing service worker
    console.log('Push: Web platform detected, using existing VAPID web push.');
    return null;
  }

  try {
    // Check current permission status
    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.warn('Push notification permission denied.');
      return null;
    }

    // Register with the native push service (FCM/APNS)
    await PushNotifications.register();

    // Wait for the registration token
    return new Promise((resolve) => {
      PushNotifications.addListener('registration', (token) => {
        console.log('Push registration token:', token.value);
        resolve({
          value: token.value,
          platform: 'fcm', // Android uses FCM
        });
      });

      PushNotifications.addListener('registrationError', (error) => {
        console.error('Push registration error:', error);
        resolve(null);
      });
    });
  } catch (error) {
    console.error('Push notification setup failed:', error);
    return null;
  }
}

/**
 * Set up listeners for push notification events.
 * Call this once during app initialization.
 * 
 * @param onNotificationReceived - Called when a notification arrives while app is in foreground
 * @param onNotificationTapped - Called when user taps a notification (from background/killed)
 */
export function setupPushListeners(
  onNotificationReceived?: (notification: { title?: string; body?: string; data?: Record<string, unknown> }) => void,
  onNotificationTapped?: (notification: { title?: string; body?: string; data?: Record<string, unknown> }) => void
): void {
  if (!isNativePlatform() || !isPluginAvailable('PushNotifications')) {
    return; // Web push listeners are handled by the service worker
  }

  // Notification received while app is in the foreground
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    console.log('Push notification received:', notification);
    onNotificationReceived?.({
      title: notification.title ?? undefined,
      body: notification.body ?? undefined,
      data: notification.data,
    });
  });

  // Notification tapped (app was in background or killed)
  PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    console.log('Push notification tapped:', action);
    onNotificationTapped?.({
      title: action.notification.title ?? undefined,
      body: action.notification.body ?? undefined,
      data: action.notification.data,
    });
  });
}

/**
 * Remove all push notification listeners.
 * Call during app cleanup if needed.
 */
export async function removePushListeners(): Promise<void> {
  if (!isNativePlatform()) return;
  await PushNotifications.removeAllListeners();
}
