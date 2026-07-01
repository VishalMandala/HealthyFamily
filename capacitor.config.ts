import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.healthyfamily.app',
  appName: 'HealthyFamily',
  webDir: 'out', // Not used for remote URL mode, but required by Capacitor
  server: {
    // For development: point at local Next.js dev server
    // For production: replace with your deployed URL (e.g., https://app.healthyfamily.in)
    url: process.env.CAPACITOR_SERVER_URL || 'http://10.0.2.2:3000', // 10.0.2.2 = host machine from Android emulator
    cleartext: true, // Allow HTTP for local dev; set false for production HTTPS
  },
  android: {
    allowMixedContent: false, // Only allow HTTPS content in production
    captureInput: true, // Allow native keyboard input
    webContentsDebuggingEnabled: true, // Disable in production
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    Camera: {
      // Use the device's default camera app
    },
  },
};

export default config;
