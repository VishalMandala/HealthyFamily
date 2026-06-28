'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore, useProfileStore } from '@/lib/store';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Award, Flame, Sun, X } from 'lucide-react';

interface EarnedBadge {
  id: string;
  badge_id: string;
  profile_id: string;
}

const badgeDetails: Record<string, { title: string; description: string; icon: React.ReactNode; color: string }> = {
  '3_day_streak': {
    title: 'On a Roll!',
    description: 'You logged medications for 3 consecutive days.',
    icon: <Flame className="w-16 h-16 text-orange-500" />,
    color: 'bg-orange-100 border-orange-200'
  },
  '7_day_streak': {
    title: 'Perfect Week!',
    description: 'You logged medications for a full week. Amazing dedication!',
    icon: <Award className="w-16 h-16 text-emerald-500" />,
    color: 'bg-emerald-100 border-emerald-200'
  },
  'early_bird': {
    title: 'Early Bird',
    description: 'You logged morning medications before 9 AM.',
    icon: <Sun className="w-16 h-16 text-yellow-500" />,
    color: 'bg-yellow-100 border-yellow-200'
  }
};

export function BadgeCelebration() {
  const { user } = useAuthStore();
  const { profiles } = useProfileStore();
  const [newBadge, setNewBadge] = useState<EarnedBadge | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    if (!user || profiles.length === 0) return;

    const profileIds = profiles.map(p => p.id);

    // Subscribe to new earned badges for any family profile
    const channel = supabase.channel('earned-badges')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'earned_badges',
          filter: `profile_id=in.(${profileIds.join(',')})`
        },
        (payload) => {
          const badge = payload.new as EarnedBadge;
          setNewBadge(badge);
          setIsOpen(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, profiles, supabase]);

  if (!newBadge || !badgeDetails[newBadge.badge_id]) return null;

  const details = badgeDetails[newBadge.badge_id];
  const profile = profiles.find(p => p.id === newBadge.profile_id);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md text-center">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">New Badge Unlocked!</DialogTitle>
          <DialogDescription className="text-center">
            {profile?.first_name} just earned a new achievement.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center justify-center p-6 space-y-4">
          <div className={`p-6 rounded-full border-4 shadow-lg animate-bounce ${details.color}`}>
            {details.icon}
          </div>
          <h3 className="text-xl font-bold">{details.title}</h3>
          <p className="text-muted-foreground">{details.description}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
