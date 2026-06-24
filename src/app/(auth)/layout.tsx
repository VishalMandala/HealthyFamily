'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';

import Image from 'next/image';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Left side - Image */}
      <div className="hidden lg:flex w-1/2 relative bg-muted">
        <Image
          src="/images/auth-hero.png"
          alt="Healthy Family"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="text-3xl font-bold mb-4">Secure your wellness journey.</h2>
          <p className="text-white/80 text-lg">One unified platform for your entire family's health records, prescriptions, and appointments.</p>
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
