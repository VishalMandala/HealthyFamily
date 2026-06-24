'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useProfileStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ShieldCheck, AlertTriangle, Clock, CheckCircle2, CalendarDays, ChevronRight, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SCREENING_GUIDELINES, SCREENING_CATEGORIES } from '@/lib/constants/screening-guidelines';
import { differenceInYears, differenceInMonths } from 'date-fns';
import Image from 'next/image';
import { formatProfileName } from '@/lib/utils';

type ScreeningStatus = 'overdue' | 'due_soon' | 'up_to_date' | 'not_applicable';

interface ProfileScreening {
  guidelineId: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  status: ScreeningStatus;
  frequencyMonths: number;
  riskFactors: string[];
}

export default function ScreeningsPage() {
  const { profiles } = useProfileStore();
  const [mounted, setMounted] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    if (profiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(profiles[0].id);
    }
  }, [profiles]);

  const selectedProfile = profiles.find(p => p.id === selectedProfileId);

  const screenings = useMemo<ProfileScreening[]>(() => {
    if (!selectedProfile) return [];

    const age = differenceInYears(new Date(), new Date(selectedProfile.dateOfBirth));
    const gender = selectedProfile.gender;

    return SCREENING_GUIDELINES
      .filter(g => {
        // Gender filter
        if (g.gender !== 'all' && g.gender !== gender) return false;
        // Age filter
        if (age < g.minAge || age > g.maxAge) return false;
        return true;
      })
      .map(g => {
        // For simplicity, we'll mark all as "overdue" or "due_soon" since we don't track completion dates yet.
        // In a full implementation, we'd cross-reference with a screening_completions table.
        let status: ScreeningStatus = 'overdue';

        // Simple heuristic: if the screening is very frequent (6 months), mark as due_soon
        if (g.frequencyMonths <= 6) status = 'due_soon';
        // One-time screenings
        if (g.frequencyMonths === 0) status = 'overdue';

        return {
          guidelineId: g.id,
          name: g.name,
          description: g.description,
          icon: g.icon,
          category: g.category,
          status,
          frequencyMonths: g.frequencyMonths,
          riskFactors: g.riskFactors,
        };
      });
  }, [selectedProfile]);

  const overdueCount = screenings.filter(s => s.status === 'overdue').length;
  const dueSoonCount = screenings.filter(s => s.status === 'due_soon').length;

  if (!mounted) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 lg:pb-8 animate-fade-in">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-emerald-500/5 border border-emerald-500/20 flex flex-col md:flex-row items-center gap-6 p-6 shadow-sm">
        <div className="w-32 h-32 md:w-40 md:h-40 relative flex-shrink-0">
          <Image 
            src="/images/platform/screenings_tools.png" 
            alt="Preventive Screenings" 
            fill 
            className="object-contain"
          />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            Preventive Screening Calendar
          </h1>
          <p className="text-muted-foreground mt-2 max-w-lg">
            Personalized health screening schedule based on age, gender, and risk factors. Stay ahead of health issues.
          </p>
        </div>
      </div>

      {/* Profile Selector */}
      {profiles.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {profiles.map(p => {
            const age = differenceInYears(new Date(), new Date(p.dateOfBirth));
            return (
              <Button
                key={p.id}
                variant={selectedProfileId === p.id ? 'default' : 'outline'}
                size="sm"
                className="gap-2"
                onClick={() => setSelectedProfileId(p.id)}
              >
                <User className="w-3.5 h-3.5" />
                {formatProfileName(p)} ({age}y, {p.gender})
              </Button>
            );
          })}
        </div>
      )}

      {profiles.length === 0 ? (
        <Card className="card-healthcare">
          <CardContent className="py-16 text-center">
            <ShieldCheck className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Profiles Found</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Create a family member profile with their date of birth and gender to see personalized screening recommendations.
            </p>
          </CardContent>
        </Card>
      ) : !selectedProfile ? null : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Card className="border-red-500/20 bg-red-500/5">
              <CardContent className="p-4 text-center">
                <AlertTriangle className="w-6 h-6 text-red-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-red-600">{overdueCount}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </CardContent>
            </Card>
            <Card className="border-amber-500/20 bg-amber-500/5">
              <CardContent className="p-4 text-center">
                <Clock className="w-6 h-6 text-amber-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-amber-600">{dueSoonCount}</p>
                <p className="text-xs text-muted-foreground">Due Soon</p>
              </CardContent>
            </Card>
            <Card className="border-green-500/20 bg-green-500/5">
              <CardContent className="p-4 text-center">
                <CheckCircle2 className="w-6 h-6 text-green-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-green-600">{screenings.length}</p>
                <p className="text-xs text-muted-foreground">Total Applicable</p>
              </CardContent>
            </Card>
          </div>

          {/* Profile Info */}
          <Card className="card-healthcare">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  {formatProfileName(selectedProfile).charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-foreground">{formatProfileName(selectedProfile)}</p>
                  <p className="text-xs text-muted-foreground">
                    {differenceInYears(new Date(), new Date(selectedProfile.dateOfBirth))} years old •{' '}
                    {selectedProfile.gender === 'male' ? 'Male' : selectedProfile.gender === 'female' ? 'Female' : 'Other'} •{' '}
                    {screenings.length} screenings recommended
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Screenings by Category */}
          {SCREENING_CATEGORIES.map(cat => {
            const catScreenings = screenings.filter(s => s.category === cat.value);
            if (catScreenings.length === 0) return null;

            return (
              <div key={cat.value} className="space-y-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <span>{cat.icon}</span> {cat.label}
                </h2>
                <div className="space-y-2">
                  {catScreenings.map(s => (
                    <Card key={s.guidelineId} className="card-healthcare">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="text-2xl flex-shrink-0 mt-0.5">{s.icon}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-semibold text-sm text-foreground">{s.name}</h4>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] uppercase tracking-wider flex-shrink-0",
                                  s.status === 'overdue' ? "bg-red-500/10 text-red-600 border-red-200" :
                                    s.status === 'due_soon' ? "bg-amber-500/10 text-amber-600 border-amber-200" :
                                      "bg-green-500/10 text-green-600 border-green-200"
                                )}
                              >
                                {s.status === 'overdue' ? '⚠ Overdue' : s.status === 'due_soon' ? '⏰ Due Soon' : '✓ Up to date'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{s.description}</p>
                            {s.frequencyMonths > 0 && (
                              <p className="text-[11px] text-primary mt-1.5 font-medium">
                                Every {s.frequencyMonths >= 12 ? `${s.frequencyMonths / 12} year${s.frequencyMonths > 12 ? 's' : ''}` : `${s.frequencyMonths} months`}
                              </p>
                            )}
                            {s.frequencyMonths === 0 && (
                              <p className="text-[11px] text-primary mt-1.5 font-medium">One-time screening</p>
                            )}
                            {s.riskFactors.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {s.riskFactors.slice(0, 3).map((rf, i) => (
                                  <Badge key={i} variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{rf}</Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}

          <p className="text-[11px] text-muted-foreground text-center max-w-lg mx-auto">
            Screening recommendations are based on WHO, CDC, and Indian NHM guidelines for average-risk individuals.
            If you have specific risk factors, consult your doctor for a personalized schedule.
          </p>
        </>
      )}
    </div>
  );
}
