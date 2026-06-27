import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';
import { NotificationManager } from '@/components/pwa/NotificationManager';
import { SyncEngine } from '@/components/SyncEngine';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const viewport = {
  themeColor: '#2563EB',
};

export const metadata: Metadata = {
  title: 'HealthyFamily — Family Healthcare Operating System',
  description: 'Connected health profiles, digital records, and telemedicine for the modern family.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'HealthyFamily',
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="application-name" content="HealthyFamily" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="HealthyFamily" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </head>
      <body className={`${plusJakartaSans.variable} font-sans antialiased`}>
        <div className="theme-provider bg-background text-foreground min-h-screen">
          {children}
          <SyncEngine />
          <NotificationManager />
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              classNames: {
                toast: 'bg-card border-border shadow-lg rounded-xl',
                title: 'text-foreground font-semibold',
                description: 'text-muted-foreground',
                actionButton: 'bg-primary text-primary-foreground',
                cancelButton: 'bg-muted text-muted-foreground',
              }
            }}
          />
        </div>
      </body>
    </html>
  );
}
