import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig, RuntimeCaching } from "serwist";
import { Serwist, NetworkFirst, StaleWhileRevalidate } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: WorkerGlobalScope & any;

const customCaching: RuntimeCaching[] = [
  // Cache Emergency Vault Page explicitly for offline access
  {
    matcher: ({ url }) => url.pathname === "/dashboard/emergency-vault",
    handler: new StaleWhileRevalidate({
      cacheName: "emergency-vault-cache",
    }),
  },
  // Cache Supabase API requests for offline support
  {
    matcher: ({ url }) => url.hostname.includes("supabase.co") && url.pathname.startsWith("/rest/v1/"),
    handler: new NetworkFirst({
      cacheName: "supabase-rest-cache",
      plugins: [
        // Ensure that only successful responses are cached
      ],
    }),
  },
  // Cache Supabase Storage (avatars, document thumbnails)
  {
    matcher: ({ url }) => url.hostname.includes("supabase.co") && url.pathname.startsWith("/storage/v1/object/public/"),
    handler: new StaleWhileRevalidate({
      cacheName: "supabase-storage-cache",
    }),
  },
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: customCaching,
});

serwist.addEventListeners();

// Push Notifications handler
self.addEventListener('push', (event: any) => {
  const data = event.data?.json() ?? {};
  const title = data.title || 'HealthyFamily';
  const options = {
    body: data.body || 'You have a new notification.',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    data: data.data || { url: '/' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event: any) => {
  event.notification.close();
  const urlToOpen = new URL(event.notification.data.url, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients: any) => {
      // Check if there is already a window/tab open with the target URL
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // If not, open a new window/tab
      if (self.clients.openWindow) {
        return self.clients.openWindow(urlToOpen);
      }
    })
  );
});
