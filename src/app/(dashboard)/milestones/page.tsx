'use client';

import React, { useState, useEffect } from 'react';
import { motion, Variants } from 'framer-motion';
import { Award, Target, Flame, Trophy, Lock, Unlock, Crown, Star, Zap, Activity, Gift } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getFamilyGamification } from '@/app/actions/gamification';
import { useProfileStore } from '@/lib/store';
import { format } from 'date-fns';
import { toast } from 'sonner';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

// Map icon names from DB to Lucide components
const IconMap: Record<string, React.ElementType> = {
  'Flame': Flame,
  'Award': Award,
  'Sun': Zap,
  'Star': Star,
  'TrendingUp': Target,
  'Zap': Zap,
  'Crown': Crown,
  'Heart': Activity,
  'default': Trophy
};

export default function MilestonesPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { profiles } = useProfileStore();
  const currentProfile = profiles[0]; // Active profile

  useEffect(() => {
    async function load() {
      try {
        const res = await getFamilyGamification();
        setData(res);
      } catch (e: any) {
        toast.error('Failed to load gamification data');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Get current profile data
  const profileData = data?.profiles?.find((p: any) => p.id === currentProfile?.id);
  const level = profileData?.level || 1;
  const xp = profileData?.xp || 0;
  
  // XP required for next level (simple formula)
  let nextLevelXp = 100;
  if (level === 2) nextLevelXp = 250;
  if (level === 3) nextLevelXp = 500;
  if (level === 4) nextLevelXp = 1000;
  if (level >= 5) nextLevelXp = 2000;
  
  // Previous level baseline
  let baseLevelXp = 0;
  if (level === 2) baseLevelXp = 100;
  if (level === 3) baseLevelXp = 250;
  if (level === 4) baseLevelXp = 500;
  if (level === 5) baseLevelXp = 1000;

  const xpProgress = Math.min(100, Math.max(0, ((xp - baseLevelXp) / (nextLevelXp - baseLevelXp)) * 100));

  // Badges
  const profileEarnedBadges = data?.earnedBadges?.filter((b: any) => b.profile_id === currentProfile?.id) || [];
  const earnedBadgeIds = new Set(profileEarnedBadges.map((b: any) => b.badge_id));
  
  // Streak
  const profileStreak = data?.streaks?.find((s: any) => s.profile_id === currentProfile?.id) || { current_streak: 0, longest_streak: 0 };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-8 pb-20 max-w-5xl mx-auto">
      
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center gap-4 border-b pb-6">
        <div className="p-4 bg-primary/10 rounded-2xl">
          <Trophy className="w-10 h-10 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Milestones & Rewards</h1>
          <p className="text-muted-foreground mt-1">Track your health journey, earn XP, and unlock badges.</p>
        </div>
      </motion.div>

      {/* Level & XP Banner */}
      <motion.div variants={itemVariants}>
        <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background relative shadow-lg">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Crown className="w-32 h-32 text-primary" />
          </div>
          <CardContent className="p-8 relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <p className="text-sm font-medium text-primary uppercase tracking-widest mb-1">Current Standing</p>
                <div className="flex items-baseline gap-3">
                  <h2 className="text-5xl font-black text-foreground">Level {level}</h2>
                  <span className="text-xl font-medium text-muted-foreground">{xp} XP</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  You need <span className="font-bold text-foreground">{nextLevelXp - xp} more XP</span> to reach Level {level + 1}.
                </p>
              </div>

              <div className="w-full md:w-1/2 space-y-3">
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-muted-foreground">Level {level}</span>
                  <span className="text-primary font-bold">Level {level + 1}</span>
                </div>
                <div className="h-4 w-full bg-secondary rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${xpProgress}%` }}
                    transition={{ duration: 1.5, ease: 'easeOut' }}
                    className="h-full bg-primary rounded-full relative"
                  >
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  </motion.div>
                </div>
                <div className="text-right text-xs text-muted-foreground">{xp} / {nextLevelXp} XP</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-8">
        
        {/* Streaks */}
        <motion.div variants={itemVariants} className="md:col-span-1 space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            Adherence Streaks
          </h3>
          <Card className="bg-orange-500/5 border-orange-500/20">
            <CardContent className="p-6 text-center space-y-4">
              <div className="mx-auto w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center">
                <Flame className={`w-10 h-10 ${profileStreak.current_streak > 0 ? 'text-orange-500 fill-orange-500 animate-pulse' : 'text-orange-300'}`} />
              </div>
              <div>
                <div className="text-4xl font-black text-foreground">{profileStreak.current_streak}</div>
                <div className="text-sm text-muted-foreground font-medium uppercase tracking-wider mt-1">Day Streak</div>
              </div>
              <div className="pt-4 border-t border-orange-500/10 flex justify-between text-sm">
                <span className="text-muted-foreground">Longest Streak</span>
                <span className="font-bold">{profileStreak.longest_streak} Days</span>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-primary/5 border-primary/20 mt-4">
             <CardContent className="p-4 flex items-start gap-3">
               <Gift className="w-5 h-5 text-primary shrink-0 mt-0.5" />
               <p className="text-sm text-muted-foreground">
                 Log your medications daily and upload lab reports to earn XP faster!
               </p>
             </CardContent>
          </Card>
        </motion.div>

        {/* Trophy Room (Badges) */}
        <motion.div variants={itemVariants} className="md:col-span-2 space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            Trophy Room
          </h3>
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                {data?.allBadges?.map((badge: any) => {
                  const isEarned = earnedBadgeIds.has(badge.id);
                  const Icon = IconMap[badge.icon_name] || IconMap['default'];
                  
                  return (
                    <div key={badge.id} className={`flex flex-col items-center text-center space-y-3 p-4 rounded-xl transition-all ${isEarned ? 'bg-secondary/50 border border-primary/20 shadow-sm' : 'opacity-60 grayscale'}`}>
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center ${isEarned ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
                        {isEarned ? (
                          <Icon className="w-8 h-8 drop-shadow-md" />
                        ) : (
                          <Lock className="w-8 h-8" />
                        )}
                      </div>
                      <div>
                        <h4 className={`font-bold text-sm ${isEarned ? 'text-foreground' : 'text-muted-foreground'}`}>{badge.name}</h4>
                        <p className="text-xs text-muted-foreground mt-1 max-w-[120px] mx-auto line-clamp-2">{badge.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </div>
    </motion.div>
  );
}
