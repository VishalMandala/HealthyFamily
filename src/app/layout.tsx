import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HealthyFamily — Family Healthcare Operating System",
  description:
    "Coordinate healthcare for your entire family. Manage medications, appointments, health records, and more — all in one secure, private platform.",
  manifest: "/manifest.json",
  keywords: [
    "healthcare",
    "family health",
    "medication tracker",
    "health records",
    "appointment management",
    "prescription management",
    "caregiver",
    "elderly care",
    "pregnancy tracker",
  ],
  authors: [{ name: "HealthyFamily" }],
  openGraph: {
    title: "HealthyFamily — Family Healthcare Operating System",
    description:
      "One family. One health. One place. Coordinate healthcare for elderly parents, children, and everyone in between.",
    type: "website",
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
        <meta name="color-scheme" content="light dark" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </head>
      <body className={`${plusJakartaSans.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delay={300}>
            {children}
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                className: 'font-sans',
              }}
            />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
