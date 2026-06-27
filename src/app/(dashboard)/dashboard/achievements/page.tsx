'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Flame, Sun, Trophy, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getFamilyGamification } from '@/app/actions/gamification';
import { toast } from 'sonner';

const getBadgeIcon = (iconName: string) => {
  switch (iconName) {
    case 'Flame': return <Flame className="w-8 h-8 text-orange-500" />;
    case 'Award': return <Award className="w-8 h-8 text-yellow-500" />;
    case 'Sun': return <Sun className="w-8 h-8 text-amber-500" />;
    default: return <Trophy className="w-8 h-8 text-primary" />;
  }
};

export default function AchievementsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const result = await getFamilyGamification();
        setData(result);
      } catch (e) {
        toast.error('Failed to load achievements');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data || data.profiles.length === 0) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <Trophy className="w-12 h-12 mx-auto mb-4 opacity-20" />
        <p>No family profiles found.</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="space-y-8 pb-12"
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Trophy className="w-8 h-8 text-yellow-500" />
          Health Journey Achievements
        </h1>
        <p className="text-muted-foreground mt-1">Track medication streaks and unlock badges together.</p>
      </div>

      <div className="grid gap-6">
        {data.profiles.map((profile: any) => {
          const streak = data.streaks.find((s: any) => s.profile_id === profile.id);
          const userBadges = data.earnedBadges.filter((b: any) => b.profile_id === profile.id);
          const initials = `${profile.first_name[0]}${profile.last_name ? profile.last_name[0] : ''}`.toUpperCase();

          return (
            <Card key={profile.id} className="border bg-card overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-4">
                  <Avatar className="w-12 h-12 border-2 border-background shadow-sm">
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{profile.first_name} {profile.last_name}</CardTitle>
                    <CardDescription>Health progress</CardDescription>
                  </div>
                  <div className="ml-auto flex items-center gap-2 bg-orange-500/10 text-orange-600 px-3 py-1.5 rounded-full">
                    <Flame className="w-4 h-4 fill-orange-500" />
                    <span className="font-bold text-sm">
                      {streak?.current_streak || 0} Day Streak
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {data.allBadges.map((badge: any) => {
                    const isEarned = userBadges.some((ub: any) => ub.badge_id === badge.id);
                    
                    return (
                      <div 
                        key={badge.id}
                        className={`flex flex-col items-center text-center p-4 rounded-xl border transition-all ${
                          isEarned 
                            ? 'bg-card border-primary/20 shadow-sm' 
                            : 'bg-muted/30 border-dashed opacity-60 grayscale'
                        }`}
                      >
                        <div className={`p-3 rounded-full mb-3 ${isEarned ? 'bg-primary/10' : 'bg-muted'}`}>
                          {getBadgeIcon(badge.icon_name)}
                        </div>
                        <h4 className="font-bold text-sm text-foreground mb-1">{badge.name}</h4>
                        <p className="text-[10px] text-muted-foreground leading-tight">
                          {badge.description}
                        </p>
                        {isEarned && (
                          <div className="mt-2 text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                            Unlocked
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
