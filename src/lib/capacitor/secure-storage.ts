/**
 * Secure Storage Adapter for Supabase Auth
 * 
 * This adapter wraps `capacitor-secure-storage-plugin` to implement
 * the Supabase `SupportedStorage` interface. When running in a native
 * Capacitor shell, auth tokens (access_token, refresh_token) are stored
 * in the Android Keystore / iOS Keychain instead of localStorage.
 * 
 * IMPORTANT: Simply installing the secure storage plugin does nothing.
 * The Supabase client must be explicitly configured to USE this adapter
 * as its storage backend. That wiring happens in `client.ts`.
 */

import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { isNativePlatform } from './index';

/**
 * A storage adapter that satisfies Supabase's `SupportedStorage` interface.
 * 
 * On native platforms: uses Android Keystore / iOS Keychain via the 
 * capacitor-secure-storage-plugin.
 * 
 * On web: falls back to localStorage (the default Supabase behavior).
 */
export const capacitorSecureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (!isNativePlatform()) {
      return localStorage.getItem(key);
    }
    try {
      const result = await SecureStoragePlugin.get({ key });
      return result.value;
    } catch {
      // Key doesn't exist in secure storage
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (!isNativePlatform()) {
      localStorage.setItem(key, value);
      return;
    }
    await SecureStoragePlugin.set({ key, value });
  },

  async removeItem(key: string): Promise<void> {
    if (!isNativePlatform()) {
      localStorage.removeItem(key);
      return;
    }
    try {
      await SecureStoragePlugin.remove({ key });
    } catch {
      // Key didn't exist — no-op
    }
  },
};
