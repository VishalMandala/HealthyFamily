import { createBrowserClient } from '@supabase/ssr';
import { capacitorSecureStorage } from '@/lib/capacitor/secure-storage';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        // Route session tokens through the secure storage adapter.
        // On native (Capacitor): tokens go to Android Keystore / iOS Keychain.
        // On web (PWA): falls back to localStorage (default behavior).
        // Without this line, installing the secure storage plugin does NOTHING.
        storage: capacitorSecureStorage,
      },
    }
  );
}
