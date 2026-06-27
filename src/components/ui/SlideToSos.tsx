'use client';

import React, { useState, useEffect } from 'react';
import { motion, useAnimation, useMotionValue, useTransform } from 'framer-motion';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SlideToSosProps {
  onTrigger: () => void;
}

export function SlideToSos({ onTrigger }: SlideToSosProps) {
  const [isTriggered, setIsTriggered] = useState(false);
  const containerWidth = 300; // Approximation for mobile
  const sliderWidth = 64;
  const maxDrag = containerWidth - sliderWidth - 16; // 8px padding on each side

  const x = useMotionValue(0);
  const controls = useAnimation();
  
  // Opacity of text decreases as we drag
  const textOpacity = useTransform(x, [0, maxDrag / 2], [1, 0]);
  // Background turns redder as we drag
  const bgOpacity = useTransform(x, [0, maxDrag], [0, 1]);

  useEffect(() => {
    // Reset if we somehow re-mount without unmounting
    setIsTriggered(false);
  }, []);

  const handleDragEnd = (event: any, info: any) => {
    if (info.offset.x > maxDrag * 0.8) {
      // Trigger SOS
      setIsTriggered(true);
      controls.start({ x: maxDrag });
      onTrigger();
    } else {
      // Snap back
      controls.start({ x: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } });
    }
  };

  return (
    <div 
      className={cn(
        "relative w-full max-w-sm h-20 mx-auto rounded-[2.5rem] p-2 flex items-center overflow-hidden transition-all duration-300",
        isTriggered ? "bg-destructive shadow-[0_0_30px_rgba(239,68,68,0.5)]" : "bg-destructive/10 dark:bg-destructive/20 border-2 border-destructive/20"
      )}
    >
      {/* Dynamic intense red background behind slider */}
      <motion.div 
        className="absolute inset-0 bg-destructive origin-left"
        style={{ opacity: bgOpacity }}
      />
      
      <motion.div 
        className="absolute w-full text-center inset-0 flex items-center justify-center pointer-events-none"
        style={{ opacity: isTriggered ? 0 : textOpacity }}
      >
        <span className="text-destructive font-black tracking-widest uppercase ml-12 text-sm sm:text-base">
          Slide to SOS <ArrowRight className="inline w-4 h-4 ml-1 animate-pulse" />
        </span>
      </motion.div>

      <motion.div
        drag={isTriggered ? false : "x"}
        dragConstraints={{ left: 0, right: maxDrag }}
        dragElastic={0.1}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        animate={controls}
        style={{ x }}
        className={cn(
          "relative z-10 w-16 h-16 rounded-full flex items-center justify-center shadow-md cursor-grab active:cursor-grabbing shrink-0",
          isTriggered ? "bg-white text-destructive" : "bg-destructive text-white"
        )}
      >
        <ShieldAlert className={cn("w-8 h-8", isTriggered ? "" : "animate-pulse")} />
      </motion.div>
    </div>
  );
}
