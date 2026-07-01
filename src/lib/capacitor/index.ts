/**
 * Capacitor Native Capabilities Layer
 * 
 * Provides feature detection and native plugin wrappers.
 * When running in a Capacitor native shell, uses native APIs.
 * When running as a PWA in the browser, falls back gracefully.
 */

import { Capacitor } from '@capacitor/core';

/**
 * Returns true if the app is running inside a Capacitor native shell
 * (Android/iOS), false if running as a PWA in the browser.
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Returns the current platform: 'android', 'ios', or 'web'
 */
export function getPlatform(): string {
  return Capacitor.getPlatform();
}

/**
 * Check if a specific plugin is available on the current platform.
 */
export function isPluginAvailable(pluginName: string): boolean {
  return Capacitor.isPluginAvailable(pluginName);
}
