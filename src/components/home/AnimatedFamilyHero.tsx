'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { Heart } from 'lucide-react';

const allAvatars = [
  // Inner Ring (7 avatars)
  { id: 'doctor', src: '/avatars/doctor.png', alt: 'Doctor', size: 110, ring: 'inner', angle: 0, delay: 0, floatY: 15, bgColor: 'bg-blue-100' },
  { id: 'grandfather', src: '/avatars/grandfather.png', alt: 'Grandfather', size: 95, ring: 'inner', angle: 51, delay: 0.2, floatY: -10, bgColor: 'bg-orange-100' },
  { id: 'grandmother', src: '/avatars/grandmother.png', alt: 'Grandmother', size: 100, ring: 'inner', angle: 102, delay: 0.4, floatY: 12, bgColor: 'bg-pink-100' },
  { id: 'father', src: '/avatars/father.png', alt: 'Father', size: 105, ring: 'inner', angle: 154, delay: 0.6, floatY: -15, bgColor: 'bg-green-100' },
  { id: 'mother', src: '/avatars/mother.png', alt: 'Mother', size: 105, ring: 'inner', angle: 205, delay: 0.8, floatY: 10, bgColor: 'bg-yellow-100' },
  { id: 'boy', src: '/avatars/boy.png', alt: 'Boy', size: 90, ring: 'inner', angle: 257, delay: 1.0, floatY: -8, bgColor: 'bg-orange-100' },
  { id: 'girl', src: '/avatars/girl.png', alt: 'Girl', size: 90, ring: 'inner', angle: 308, delay: 1.2, floatY: 14, bgColor: 'bg-purple-100' },
  
  // Outer Ring (10 Indian avatars)
  { id: 'indian_doctor_f', src: '/avatars/indian_doctor_f.png', alt: 'Indian Female Doctor', size: 115, ring: 'outer', angle: 0, delay: 1.4, floatY: -12, bgColor: 'bg-blue-100' },
  { id: 'indian_grandfather', src: '/avatars/indian_grandfather.png', alt: 'Indian Grandfather', size: 100, ring: 'outer', angle: 36, delay: 1.6, floatY: 15, bgColor: 'bg-orange-100' },
  { id: 'indian_grandmother', src: '/avatars/indian_grandmother.png', alt: 'Indian Grandmother', size: 105, ring: 'outer', angle: 72, delay: 1.8, floatY: -10, bgColor: 'bg-pink-100' },
  { id: 'indian_uncle', src: '/avatars/indian_uncle.png', alt: 'Indian Uncle', size: 105, ring: 'outer', angle: 108, delay: 2.0, floatY: 12, bgColor: 'bg-green-100' },
  { id: 'indian_father', src: '/avatars/indian_father.png', alt: 'Indian Father', size: 110, ring: 'outer', angle: 144, delay: 2.2, floatY: -14, bgColor: 'bg-purple-100' },
  { id: 'indian_mother', src: '/avatars/indian_mother.png', alt: 'Indian Mother', size: 110, ring: 'outer', angle: 180, delay: 2.4, floatY: 16, bgColor: 'bg-orange-100' },
  { id: 'indian_aunt', src: '/avatars/indian_aunt.png', alt: 'Indian Aunt', size: 105, ring: 'outer', angle: 216, delay: 2.6, floatY: -11, bgColor: 'bg-yellow-100' },
  { id: 'indian_boy', src: '/avatars/indian_boy.png', alt: 'Indian Boy', size: 95, ring: 'outer', angle: 252, delay: 2.8, floatY: 13, bgColor: 'bg-teal-100' },
  { id: 'indian_girl', src: '/avatars/indian_girl.png', alt: 'Indian Girl', size: 95, ring: 'outer', angle: 288, delay: 3.0, floatY: -9, bgColor: 'bg-fuchsia-100' },
  { id: 'indian_doctor_m', src: '/avatars/indian_doctor_m.png', alt: 'Indian Male Doctor', size: 115, ring: 'outer', angle: 324, delay: 3.2, floatY: 18, bgColor: 'bg-cyan-100' },
];

export function AnimatedFamilyHero() {
  return (
    <div className="relative w-full max-w-7xl mx-auto min-h-[700px] flex items-center justify-center">
      
      {/* Background glow effects */}
      <div className="absolute inset-0 bg-primary/5 rounded-full blur-3xl scale-150 animate-pulse-gentle pointer-events-none" />
      
      {/* Center Core */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="relative z-10 flex flex-col items-center justify-center text-center p-6 sm:p-8 bg-glass-bg backdrop-blur-xl border border-glass-border shadow-glass rounded-3xl max-w-xs"
      >
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-glow-blue mb-4">
          <Heart className="w-7 h-7 sm:w-8 sm:h-8 text-white fill-white/20 animate-pulse" />
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground tracking-tight mb-2">
          HealthyFamily
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm max-w-[220px]">
          One family. One health. One place.
        </p>
      </motion.div>

      {/* Orbiting Avatars */}
      {allAvatars.map((avatar) => {
        // Stretch the horizontal radius significantly to fill the wide screen
        const radiusX = avatar.ring === 'inner' ? 400 : 650;
        const radiusY = avatar.ring === 'inner' ? 180 : 300;
        
        // Convert angle to radians, subtracting 90 so 0 degrees is top center
        const rad = (avatar.angle - 90) * (Math.PI / 180);
        
        // Calculate X and Y offsets from the center (rounded to prevent hydration mismatch)
        const xOffset = Math.round(Math.cos(rad) * radiusX);
        const yOffset = Math.round(Math.sin(rad) * radiusY);
        
        return (
          <div
            key={avatar.id}
            style={{
              position: 'absolute',
              top: `calc(50% + ${yOffset}px)`,
              left: `calc(50% + ${xOffset}px)`,
              transform: 'translate(-50%, -50%)',
            }}
            className="z-0"
          >
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 20,
                delay: avatar.delay * 0.15,
              }}
            >
              <motion.div
                animate={{
                  y: [0, avatar.floatY, 0],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: avatar.delay * 0.3,
                }}
                className="relative"
              >
                <div 
                  className={`relative rounded-full ${avatar.bgColor || 'bg-white'} shadow-2xl border-4 border-white overflow-hidden flex items-center justify-center`}
                  style={{ width: avatar.size, height: avatar.size }}
                >
                  <Image
                    src={`${avatar.src}?v=final`}
                    alt={avatar.alt}
                    fill
                    unoptimized
                    sizes={`${avatar.size}px`}
                    style={{ objectFit: 'cover', transform: 'scale(1.15) translateY(8px)' }}
                  />
                </div>
              </motion.div>
            </motion.div>
          </div>
        );
      })}

    </div>
  );
}
