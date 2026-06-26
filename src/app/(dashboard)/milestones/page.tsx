'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useProfileStore, useMilestoneStore, useGrowthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, Circle, AlertTriangle, Baby, User, Clock, Printer } from 'lucide-react';
import { GrowthCharts } from '@/components/GrowthCharts';
import { cn } from '@/lib/utils';
import { differenceInMonths } from 'date-fns';
import { PEDIATRIC_MILESTONES, MILESTONE_CATEGORIES } from '@/lib/constants/pediatric-milestones';
import { toast } from 'sonner';
import Image from 'next/image';
import Link from 'next/link';
import { formatProfileName } from '@/lib/utils';

export default function MilestonesPage() {
  const { profiles } = useProfileStore();
  const { achievements, addAchievement, removeAchievement, initialize: initMilestones, getAchievementsForProfile } = useMilestoneStore();
  const { initialize: initGrowth } = useGrowthStore();
  const [mounted, setMounted] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    initMilestones();
    initGrowth();
  }, []);

  // Filter to children under 6 years
  const childProfiles = useMemo(() => {
    return profiles.filter(p => {
      const ageMonths = differenceInMonths(new Date(), new Date(p.dateOfBirth));
      return ageMonths >= 0 && ageMonths <= 72; // 0-6 years
    });
  }, [profiles]);

  useEffect(() => {
    if (childProfiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(childProfiles[0].id);
    }
  }, [childProfiles]);

  const selectedProfile = childProfiles.find(p => p.id === selectedProfileId);
  const ageInMonths = selectedProfile
    ? differenceInMonths(new Date(), new Date(selectedProfile.dateOfBirth))
    : 0;

  const profileAchievements = selectedProfileId
    ? getAchievementsForProfile(selectedProfileId)
    : [];
  const achievedKeys = new Set(profileAchievements.map(a => a.milestoneKey));

  const handleToggleMilestone = async (milestoneKey: string) => {
    if (!selectedProfileId) return;
    if (achievedKeys.has(milestoneKey)) {
      const achievement = profileAchievements.find(a => a.milestoneKey === milestoneKey);
      if (achievement) {
        await removeAchievement(achievement.id);
        toast.info('Milestone unmarked.');
      }
    } else {
      await addAchievement({
        id: `ms-${Date.now()}`,
        profileId: selectedProfileId,
        milestoneKey,
        achievedDate: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      toast.success('Milestone achieved! 🎉');
    }
  };

  // Calculate stats
  const applicableMilestones = PEDIATRIC_MILESTONES.filter(m => m.expectedMonthMax <= ageInMonths + 3);
  const achievedCount = applicableMilestones.filter(m => achievedKeys.has(m.key)).length;
  const delayedCount = applicableMilestones.filter(m => !achievedKeys.has(m.key) && m.expectedMonthMax < ageInMonths).length;
  const onTrackCount = applicableMilestones.filter(m =>
    !achievedKeys.has(m.key) && m.expectedMonthMin <= ageInMonths && m.expectedMonthMax >= ageInMonths
  ).length;

  const handleExport = () => {
    window.print();
  };

  if (!mounted) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 lg:pb-8 animate-fade-in">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-muted/20 border border-primary/10 flex flex-col md:flex-row items-center gap-6 p-6 md:p-8 shadow-sm">
        <div className="w-32 h-32 md:w-40 md:h-40 relative flex-shrink-0">
          <Image 
            src="/images/platform/milestones_toddler.png" 
            alt="Toddler Milestones" 
            fill 
            className="object-contain"
          />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
            Developmental Milestones
          </h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Track your child's growth and developmental milestones from 0-6 years. Early detection of delays can change outcomes.
          </p>
        </div>
      </div>

      {childProfiles.length === 0 ? (
        <Card className="card-healthcare">
          <CardContent className="py-16 text-center">
            <Baby className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Children Under 6 Found</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              This tracker is designed for children aged 0-6 years. Add a child profile with their date of birth to start tracking developmental milestones.
            </p>
            <Link href="/profiles" className={buttonVariants({ variant: "default" })}>
              Add Child Profile
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Profile selector */}
          <div className="flex flex-col gap-2 mb-4">
            <span className="text-sm font-medium text-muted-foreground">Tracking milestones for:</span>
            <div className="flex gap-2 flex-wrap">
              {childProfiles.map(p => {
                const months = differenceInMonths(new Date(), new Date(p.dateOfBirth));
                const years = Math.floor(months / 12);
                const remMonths = months % 12;
                return (
                  <Button
                    key={p.id}
                    variant={selectedProfileId === p.id ? 'default' : 'outline'}
                    size="sm"
                    className="gap-2 rounded-full px-4"
                    onClick={() => setSelectedProfileId(p.id)}
                  >
                    <User className="w-4 h-4" />
                    {formatProfileName(p)} <span className="opacity-70 font-normal">({years}y {remMonths}m)</span>
                  </Button>
                );
              })}
            </div>
          </div>

          {selectedProfile && (
            <Tabs defaultValue="milestones" className="space-y-6">
              <div className="flex items-center justify-between">
                <TabsList>
                  <TabsTrigger value="milestones">Milestones</TabsTrigger>
                  <TabsTrigger value="growth">Growth Charts</TabsTrigger>
                </TabsList>
                
                <Button variant="outline" size="sm" onClick={handleExport} className="gap-2 hidden md:flex print:hidden">
                  <Printer className="w-4 h-4" /> Export Report
                </Button>
              </div>

              <TabsContent value="milestones" className="space-y-6">
                {/* Age & Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:grid-cols-4">
                <Card className="bg-primary/5 border-primary/20">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-bold text-primary">{ageInMonths}</p>
                    <p className="text-xs text-muted-foreground">Months Old</p>
                  </CardContent>
                </Card>
                <Card className="bg-green-500/5 border-green-500/20">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-bold text-green-600">{achievedCount}</p>
                    <p className="text-xs text-muted-foreground">Achieved</p>
                  </CardContent>
                </Card>
                <Card className="bg-amber-500/5 border-amber-500/20">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-bold text-amber-600">{onTrackCount}</p>
                    <p className="text-xs text-muted-foreground">Expected Now</p>
                  </CardContent>
                </Card>
                <Card className={cn("border", delayedCount > 0 ? "bg-red-500/5 border-red-500/20" : "bg-muted/50")}>
                  <CardContent className="p-3 text-center">
                    <p className={cn("text-2xl font-bold", delayedCount > 0 ? "text-red-600" : "text-muted-foreground")}>{delayedCount}</p>
                    <p className="text-xs text-muted-foreground">May Need Attention</p>
                  </CardContent>
                </Card>
              </div>

              {/* Milestones by Category */}
              {MILESTONE_CATEGORIES.map(cat => {
                const catMilestones = PEDIATRIC_MILESTONES
                  .filter(m => m.category === cat.value)
                  .filter(m => m.expectedMonthMin <= ageInMonths + 6); // Show milestones up to 6 months ahead

                if (catMilestones.length === 0) return null;

                return (
                  <div key={cat.value} className="space-y-3">
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <span>{cat.icon}</span> {cat.label}
                      <span className="text-xs text-muted-foreground font-normal ml-1">— {cat.description}</span>
                    </h2>
                    <div className="space-y-2">
                      {catMilestones.map(milestone => {
                        const isAchieved = achievedKeys.has(milestone.key);
                        const isPastDue = milestone.expectedMonthMax < ageInMonths && !isAchieved;
                        const isCurrent = milestone.expectedMonthMin <= ageInMonths && milestone.expectedMonthMax >= ageInMonths && !isAchieved;
                        const isFuture = milestone.expectedMonthMin > ageInMonths;

                        return (
                          <Card
                            key={milestone.key}
                            className={cn(
                              "card-healthcare cursor-pointer transition-all hover:shadow-md",
                              isAchieved && "border-green-500/30 bg-green-500/5",
                              isPastDue && "border-red-500/30 bg-red-500/5",
                              isCurrent && "border-amber-500/30 bg-amber-500/5",
                              isFuture && "opacity-60"
                            )}
                            onClick={() => handleToggleMilestone(milestone.key)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-start gap-3">
                                <div className="mt-0.5">
                                  {isAchieved ? (
                                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                                  ) : isPastDue ? (
                                    <AlertTriangle className="w-5 h-5 text-red-500" />
                                  ) : isCurrent ? (
                                    <Clock className="w-5 h-5 text-amber-500" />
                                  ) : (
                                    <Circle className="w-5 h-5 text-muted-foreground" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className={cn(
                                      "text-sm font-semibold",
                                      isAchieved ? "text-green-700 dark:text-green-400 line-through" : "text-foreground"
                                    )}>
                                      {milestone.name}
                                    </h4>
                                    <Badge variant="outline" className="text-[10px] flex-shrink-0">
                                      {milestone.expectedMonthMin}-{milestone.expectedMonthMax}mo
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">{milestone.description}</p>
                                  {isPastDue && (
                                    <p className="text-xs text-red-600 dark:text-red-400 mt-2 font-medium flex items-center gap-1">
                                      <AlertTriangle className="w-3 h-3" />
                                      {milestone.delayWarning}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <p className="text-[11px] text-muted-foreground text-center max-w-lg mx-auto">
                Every child develops at their own pace. These milestones are general guidelines. A delay in one area doesn't necessarily indicate a problem.
                If you have concerns, consult your pediatrician for a professional assessment.
              </p>
              </TabsContent>

              <TabsContent value="growth" className="space-y-6">
                <GrowthCharts 
                  profileId={selectedProfile.id} 
                  gender={selectedProfile.gender === 'female' ? 'female' : 'male'} 
                  dateOfBirth={selectedProfile.dateOfBirth} 
                />
              </TabsContent>
            </Tabs>
          )}
        </>
      )}
    </div>
  );
}
