import React from 'react';
import { motion } from 'framer-motion';

interface SleepStageBarProps {
  deep: number;
  light: number;
  rem: number;
  awake: number;
}

export function SleepStageBar({ deep, light, rem, awake }: SleepStageBarProps) {
  const total = deep + light + rem + awake;
  const pDeep = total > 0 ? (deep / total) * 100 : 0;
  const pLight = total > 0 ? (light / total) * 100 : 0;
  const pRem = total > 0 ? (rem / total) * 100 : 0;
  const pAwake = total > 0 ? (awake / total) * 100 : 0;

  return (
    <div className="space-y-3">
      {/* Bar */}
      <div className="h-4 w-full bg-muted rounded-full overflow-hidden flex">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pAwake}%` }}
          transition={{ duration: 1 }}
          className="h-full bg-amber-400"
          title={`Awake: ${awake}m`}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pRem}%` }}
          transition={{ duration: 1 }}
          className="h-full bg-violet-400"
          title={`REM: ${rem}m`}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pLight}%` }}
          transition={{ duration: 1 }}
          className="h-full bg-sky-400"
          title={`Light: ${light}m`}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pDeep}%` }}
          transition={{ duration: 1 }}
          className="h-full bg-indigo-600"
          title={`Deep: ${deep}m`}
        />
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          Awake ({Math.round(pAwake)}%)
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-violet-400" />
          REM ({Math.round(pRem)}%)
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-sky-400" />
          Light ({Math.round(pLight)}%)
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-indigo-600" />
          Deep ({Math.round(pDeep)}%)
        </div>
      </div>
    </div>
  );
}
