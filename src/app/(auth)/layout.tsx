'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart } from 'lucide-react';
import Image from 'next/image';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  let heroImage = '/images/patient-hero.png';
  let heroTitle = 'Secure your wellness journey.';
  let heroDesc = 'One unified platform for your entire family\'s health records, prescriptions, and appointments.';

  if (pathname.includes('/doctor')) {
    heroImage = '/images/doctor-hero.png';
    heroTitle = 'Empowering healthcare professionals.';
    heroDesc = 'Manage your patients, appointments, and prescriptions in one modern dashboard.';
  } else if (pathname.includes('/pharmacy')) {
    heroImage = '/images/pharmacy-hero.png';
    heroTitle = 'Streamline your pharmacy operations.';
    heroDesc = 'Receive digital prescriptions, manage billing, and fulfill orders with ease.';
  } else if (pathname.includes('/hospital')) {
    heroImage = '/images/hospital-hero.png';
    heroTitle = 'Centralized Hospital Management.';
    heroDesc = 'Manage staff, departments, and overarching institution settings securely.';
  } else if (pathname.includes('/diagnostic')) {
    heroImage = '/images/diagnostic-hero.png';
    heroTitle = 'Advanced Diagnostic Portal.';
    heroDesc = 'Streamline test results, lab appointments, and medical analyses seamlessly.';
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - Image */}
      <div className="hidden lg:flex w-1/2 relative bg-muted">
        <Image
          src={heroImage}
          alt="Healthy Family"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="text-3xl font-bold mb-4">{heroTitle}</h2>
          <p className="text-white/80 text-lg">{heroDesc}</p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex flex-col py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-background overflow-y-auto h-screen">
        <div className="mx-auto w-full max-w-2xl my-auto">
          <div className="flex flex-col items-center justify-center mb-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Heart className="w-6 h-6" />
              </div>
              <span className="text-2xl font-bold text-foreground tracking-tight">HealthyFamily</span>
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
