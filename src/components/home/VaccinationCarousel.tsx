'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

const vaccinationSlides = [
  {
    id: 1,
    src: '/images/avatars/vaccination_toddler_1782011108233.png',
    title: 'Infant Immunizations',
    description: 'Never miss a critical milestone for your baby\'s first 2 years of vaccinations.',
  },
  {
    id: 2,
    src: '/images/avatars/vaccination_kid_1782010896290.png',
    title: 'Pediatric Vaccinations',
    description: 'Track and schedule essential childhood immunizations to keep your little ones safe.',
  },
  {
    id: 2,
    src: '/images/avatars/vaccination_adult_1782010910176.png',
    title: 'Adult Immunization',
    description: 'Stay updated with flu shots, boosters, and adult vaccines effortlessly.',
  },
  {
    id: 3,
    src: '/images/avatars/vaccination_traveler_1782010923345.png',
    title: 'Traveler Vaccines',
    description: 'Get tailored vaccine recommendations and tracking for your international journeys.',
  },
  {
    id: 4,
    src: '/images/avatars/vaccination_elderly_1782010936776.png',
    title: 'Senior Care Protection',
    description: 'Ensure the elderly in your family receive critical immunizations on time.',
  },
];

export function VaccinationCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % vaccinationSlides.length);
    }, 4000); // 4 seconds per slide
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="py-16 bg-muted/20 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground">
            Vaccination Management for Everyone
          </h2>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            From newborns to world travelers and seniors—manage every vaccine requirement seamlessly.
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
                src={vaccinationSlides[currentIndex].src}
                alt={vaccinationSlides[currentIndex].title}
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
                  {vaccinationSlides[currentIndex].title}
                </motion.h3>
                <motion.p 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="text-base md:text-xl text-gray-200 max-w-2xl"
                >
                  {vaccinationSlides[currentIndex].description}
                </motion.p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Indicators */}
          <div className="absolute bottom-4 right-4 md:bottom-8 md:right-10 z-30 flex gap-2">
            {vaccinationSlides.map((_, i) => (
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
