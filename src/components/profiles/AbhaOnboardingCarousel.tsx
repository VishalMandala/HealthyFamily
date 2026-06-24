"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, MapPin, Search, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AbhaOnboardingCarouselProps {
  onComplete: () => void;
}

const slides = [
  {
    id: 'intro',
    title: 'What is the ABHA address?',
    description: 'It\'s an easy-to-remember personal health record account, which you can use to enable the exchange of health records seamlessly.',
    icon: <ShieldCheck className="w-16 h-16 text-emerald-500" />,
    color: 'bg-emerald-50 dark:bg-emerald-950/30',
  },
  {
    id: 'search',
    title: 'Search Health Facilities',
    description: 'Search any nearby health facility and get your digital health records directly synced to your vault.',
    icon: <MapPin className="w-16 h-16 text-blue-500" />,
    color: 'bg-blue-50 dark:bg-blue-950/30',
  },
  {
    id: 'consent',
    title: 'Consent-based sharing',
    description: 'Share your health records with doctors or health facilities only after your explicit consent. You remain in control.',
    icon: <CheckCircle2 className="w-16 h-16 text-indigo-500" />,
    color: 'bg-indigo-50 dark:bg-indigo-950/30',
  }
];

export function AbhaOnboardingCarousel({ onComplete }: AbhaOnboardingCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const handleNext = () => {
    if (currentSlide === slides.length - 1) {
      onComplete();
    } else {
      setCurrentSlide(s => s + 1);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center text-center space-y-4"
          >
            <div className={`p-6 rounded-full ${slides[currentSlide].color} mb-2`}>
              {slides[currentSlide].icon}
            </div>
            <h3 className="text-xl font-bold text-foreground">
              {slides[currentSlide].title}
            </h3>
            <p className="text-sm text-muted-foreground max-w-[280px]">
              {slides[currentSlide].description}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex flex-col items-center gap-6">
          {/* Pagination dots */}
          <div className="flex gap-2">
            {slides.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === currentSlide ? 'w-6 bg-primary' : 'w-1.5 bg-muted'
                }`}
              />
            ))}
          </div>

          <Button 
            onClick={handleNext}
            className="w-full sm:w-auto min-w-[200px]"
          >
            {currentSlide === slides.length - 1 ? 'Link Account Now' : 'Continue'}
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
