'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Flame, Trophy, Star, Target } from 'lucide-react';
import { motion } from 'framer-motion';

interface LevelProgressProps {
  stats: {
    total_points: number;
    current_level: number;
    current_streak: number;
  };
}

export function LevelProgress({ stats }: LevelProgressProps) {
  // Level up every 100 points
  const pointsForCurrentLevel = (stats.current_level - 1) * 100;
  const pointsForNextLevel = stats.current_level * 100;
  const pointsInLevel = stats.total_points - pointsForCurrentLevel;
  const progressPercentage = Math.max(0, Math.min(100, (pointsInLevel / 100) * 100));

  return (
    <Card className="border-border/50 shadow-sm bg-gradient-to-br from-card to-card/50">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start justify-between">
          
          {/* Level Badge */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
              <div className="relative w-20 h-20 rounded-full bg-gradient-to-tr from-primary to-blue-400 p-1 shadow-lg">
                <div className="w-full h-full rounded-full bg-card flex flex-col items-center justify-center">
                  <span className="text-xs font-semibold text-muted-foreground">LEVEL</span>
                  <span className="text-3xl font-black text-foreground">{stats.current_level}</span>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">Pharmacist Scholar</h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                <Target className="w-4 h-4 text-blue-500" />
                {stats.total_points} Lifetime Points
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="flex-1 w-full max-w-md space-y-3">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-muted-foreground">Level {stats.current_level}</span>
              <span className="text-primary">{pointsInLevel} / 100 XP</span>
              <span className="text-muted-foreground">Level {stats.current_level + 1}</span>
            </div>
            <div className="h-4 bg-muted rounded-full overflow-hidden border border-border/50">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
              />
            </div>
            <p className="text-xs text-center text-muted-foreground">
              {100 - pointsInLevel} points to next level!
            </p>
          </div>

          {/* Streak & Badges */}
          <div className="flex gap-4">
            <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 min-w-[80px]">
              <Flame className="w-6 h-6 text-orange-500 mb-1" />
              <span className="text-lg font-bold text-orange-600 dark:text-orange-400">{stats.current_streak}</span>
              <span className="text-[10px] font-semibold text-orange-600/70 uppercase">Day Streak</span>
            </div>
            <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 min-w-[80px]">
              <Trophy className="w-6 h-6 text-yellow-500 mb-1" />
              <span className="text-lg font-bold text-yellow-600 dark:text-yellow-400">
                {Math.floor(stats.current_level / 2)}
              </span>
              <span className="text-[10px] font-semibold text-yellow-600/70 uppercase">Badges</span>
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  );
}
