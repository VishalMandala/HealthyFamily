'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

const avatarSlides = [
  {
    id: 1,
    src: '/images/avatars/pregnant_woman_studying_1781959807075.png',
    title: 'Educate Yourself',
    description: 'Learn about your health journey with our easy-to-understand guides.',
  },
  {
    id: 2,
    src: '/images/avatars/pregnant_woman_exercising_1781959819333.png',
    title: 'Stay Active',
    description: 'Follow personalized exercise routines safe for you and your baby.',
  },
  {
    id: 3,
    src: '/images/avatars/pregnant_woman_medicine_1781959832685.png',
    title: 'Never Miss a Dose',
    description: 'Smart medicine reminders ensure you take your supplements on time.',
  },
  {
    id: 4,
    src: '/images/avatars/pregnant_woman_reports_1781959846857.png',
    title: 'Understand Your Reports',
    description: 'AI-powered insights make reading your lab tests simple and reassuring.',
  },
];

export function AvatarCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % avatarSlides.length);
    }, 4000); // 4 seconds per slide
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="py-16 bg-background relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground">
            The HealthyFamily Journey
          </h2>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            See how HealthyFamily supports you at every step—like a personal health companion.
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
                src={avatarSlides[currentIndex].src}
                alt={avatarSlides[currentIndex].title}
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
                  {avatarSlides[currentIndex].title}
                </motion.h3>
                <motion.p 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="text-base md:text-xl text-gray-200 max-w-2xl"
                >
                  {avatarSlides[currentIndex].description}
                </motion.p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Indicators */}
          <div className="absolute bottom-4 right-4 md:bottom-8 md:right-10 z-30 flex gap-2">
            {avatarSlides.map((_, i) => (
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
