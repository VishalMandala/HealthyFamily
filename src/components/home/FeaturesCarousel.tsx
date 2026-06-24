'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

const featureSlides = [
  {
    id: 1,
    src: '/images/avatars/feature_medicine_reminder_v2_1782011684450.png',
    title: 'Smart Medicine Reminders',
    description: 'Never miss a dose. Get friendly, timely notifications to keep your health on track.',
  },
  {
    id: 2,
    src: '/images/avatars/feature_ai_report_1782011464916.png',
    title: 'AI Report Explanation',
    description: 'Understand complex medical lab reports instantly with our friendly AI companion.',
  },
  {
    id: 3,
    src: '/images/avatars/feature_health_vault_v2_1782011697214.png',
    title: 'Health Vault',
    description: 'Securely scan, store, and organize all your family\'s physical health documents in one digital vault.',
  },
  {
    id: 4,
    src: '/images/avatars/feature_family_dashboard_1782012079094.png',
    title: 'Cross-Generational Care',
    description: 'Manage medications and track health data for elderly parents or young children from a single dashboard.',
  },
  {
    id: 5,
    src: '/images/avatars/feature_family_dashboard_daughter_1782012306564.png',
    title: 'Family Care Coordination',
    description: 'Empower daughters, sons, and siblings to easily manage their loved ones\' healthcare remotely.',
  },
  {
    id: 6,
    src: '/images/avatars/feature_emergency_card_v2_1782012289554.png',
    title: 'Emergency Health Card',
    description: 'One-tap access to critical medical information like allergies and blood type when it matters most.',
  },
  {
    id: 7,
    src: '/images/avatars/feature_appointment_calendar_1782012106257.png',
    title: 'Family Appointment Calendar',
    description: 'Effortlessly schedule and track doctor visits and lab tests for the whole family.',
  },
  {
    id: 8,
    src: '/images/avatars/feature_health_insurance_1782012487802.png',
    title: 'Health Insurance Wallet',
    description: 'Keep your family\'s health insurance cards securely stored and easily accessible anytime, anywhere.',
  },
];

export function FeaturesCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featureSlides.length);
    }, 4000); // 4 seconds per slide
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="py-16 bg-background relative overflow-hidden border-t border-border/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground">
            Smart Features, Simplified Health
          </h2>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            Experience peace of mind with intelligent tools designed to manage your family's health effortlessly.
          </p>
        </div>

        <div className="relative max-w-4xl mx-auto aspect-[16/9] md:aspect-[21/9] rounded-2xl overflow-hidden shadow-2xl bg-card border border-border">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />
              <Image
                src={featureSlides[currentIndex].src}
                alt={featureSlides[currentIndex].title}
                fill
                className="object-cover"
                priority
              />
              
              {/* Caption Overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 z-20 text-white">
                <motion.h3 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="text-2xl md:text-4xl font-bold mb-2"
                >
                  {featureSlides[currentIndex].title}
                </motion.h3>
                <motion.p 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="text-base md:text-xl text-gray-200 max-w-2xl"
                >
                  {featureSlides[currentIndex].description}
                </motion.p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Indicators */}
          <div className="absolute bottom-4 right-4 md:bottom-8 md:right-10 z-30 flex gap-2">
            {featureSlides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === currentIndex ? 'w-8 bg-primary' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
