import React from 'react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface MetricRingProps {
  value: number;
  max: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  icon?: React.ReactNode;
  label?: string;
  className?: string;
}

export function MetricRing({
  value,
  max,
  color,
  size = 120,
  strokeWidth = 12,
  icon,
  label,
  className,
}: MetricRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const safeMax = max > 0 ? max : 1;
  const percent = Math.min(Math.max(value / safeMax, 0), 1);
  const offset = circumference - percent * circumference;

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90 w-full h-full">
          {/* Background Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            className="text-muted/30"
          />
          {/* Progress Ring */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            strokeLinecap="round"
          />
        </svg>
        {/* Center Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {icon && <div className="mb-1" style={{ color }}>{icon}</div>}
          <span className="text-xl font-bold tracking-tight">{value}</span>
        </div>
      </div>
      {label && (
        <span className="mt-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
      )}
    </div>
  );
}
