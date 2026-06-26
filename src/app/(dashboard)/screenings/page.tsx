'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useProfileStore } from '@/lib/store';
import { useScreeningStore } from '@/lib/store/screenings';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ShieldCheck, AlertTriangle, Clock, CheckCircle2, CalendarDays, ChevronRight, User, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SCREENING_GUIDELINES, SCREENING_CATEGORIES } from '@/lib/constants/screening-guidelines';
import { differenceInYears, differenceInMonths, format } from 'date-fns';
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
  lastCompletedDate: string | null;
  nextDueDate: string | null;
}

export default function ScreeningsPage() {
  const { profiles } = useProfileStore();
  const { completions, fetchCompletions, logScreening } = useScreeningStore();
  
  const [mounted, setMounted] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  // Modal State
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [selectedGuidelineId, setSelectedGuidelineId] = useState<string | null>(null);
  const [completionDate, setCompletionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [completionNotes, setCompletionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (profiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(profiles[0].id);
    }
  }, [profiles]);

  useEffect(() => {
    if (selectedProfileId) {
      fetchCompletions(selectedProfileId);
    }
  }, [selectedProfileId, fetchCompletions]);

  const selectedProfile = profiles.find(p => p.id === selectedProfileId);
  const profileCompletions = selectedProfileId ? (completions[selectedProfileId] || []) : [];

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
        const history = profileCompletions.filter(c => c.guideline_id === g.id);
        const lastCompletion = history.length > 0 ? history[0] : null;
        
        let status: ScreeningStatus = 'overdue';
        let lastCompletedDate = lastCompletion ? lastCompletion.completed_date : null;
        let nextDueDate = null;

        if (lastCompletion) {
          const monthsSince = differenceInMonths(new Date(), new Date(lastCompletion.completed_date));
          if (g.frequencyMonths === 0) {
            // One-time screening done
            status = 'up_to_date';
          } else {
            const monthsRemaining = g.frequencyMonths - monthsSince;
            if (monthsRemaining < 0) {
              status = 'overdue';
            } else if (monthsRemaining <= 2) {
              status = 'due_soon';
            } else {
              status = 'up_to_date';
            }
            
            // Calculate next due date
            const nextDate = new Date(lastCompletion.completed_date);
            nextDate.setMonth(nextDate.getMonth() + g.frequencyMonths);
            nextDueDate = nextDate.toISOString();
          }
        } else {
          // Never completed
          status = 'overdue';
        }

        return {
          guidelineId: g.id,
          name: g.name,
          description: g.description,
          icon: g.icon,
          category: g.category,
          status,
          frequencyMonths: g.frequencyMonths,
          riskFactors: g.riskFactors,
          lastCompletedDate,
          nextDueDate,
        };
      });
  }, [selectedProfile, profileCompletions]);

  const overdueCount = screenings.filter(s => s.status === 'overdue').length;
  const dueSoonCount = screenings.filter(s => s.status === 'due_soon').length;
  const upToDateCount = screenings.filter(s => s.status === 'up_to_date').length;

  const handleLogScreening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfileId || !selectedGuidelineId || !completionDate) return;
    
    setIsSubmitting(true);
    await logScreening({
      profile_id: selectedProfileId,
      guideline_id: selectedGuidelineId,
      completed_date: completionDate,
      result_notes: completionNotes
    });
    setIsSubmitting(false);
    setLogModalOpen(false);
    setCompletionNotes('');
    setCompletionDate(new Date().toISOString().split('T')[0]);
  };

  const openLogModal = (guidelineId: string) => {
    setSelectedGuidelineId(guidelineId);
    setCompletionDate(new Date().toISOString().split('T')[0]);
    setCompletionNotes('');
    setLogModalOpen(true);
  };

  if (!mounted) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 lg:pb-8 animate-fade-in relative">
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
            Personalized health screening schedule based on age, gender, and risk factors. Log past screenings to update your status.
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
          <div className="grid grid-cols-3 sm:grid-cols-3 gap-4">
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
                <p className="text-2xl font-bold text-green-600">{upToDateCount}</p>
                <p className="text-xs text-muted-foreground">Up to Date</p>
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
                        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                          <div className="flex items-start gap-3 flex-1">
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
                              
                              <div className="flex items-center gap-3 mt-2">
                                {s.frequencyMonths > 0 && (
                                  <p className="text-[11px] text-primary font-medium">
                                    Every {s.frequencyMonths >= 12 ? `${s.frequencyMonths / 12} year${s.frequencyMonths > 12 ? 's' : ''}` : `${s.frequencyMonths} months`}
                                  </p>
                                )}
                                {s.frequencyMonths === 0 && (
                                  <p className="text-[11px] text-primary font-medium">One-time</p>
                                )}
                                
                                {s.lastCompletedDate && (
                                  <>
                                    <span className="text-muted-foreground text-[10px]">•</span>
                                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-green-500" />
                                      Done: {format(new Date(s.lastCompletedDate), 'MMM d, yyyy')}
                                    </p>
                                  </>
                                )}
                              </div>
                              
                              {s.riskFactors.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {s.riskFactors.slice(0, 3).map((rf, i) => (
                                    <Badge key={i} variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{rf}</Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="sm:ml-auto w-full sm:w-auto">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full sm:w-auto h-8 text-[11px] font-semibold gap-1.5"
                              onClick={() => openLogModal(s.guidelineId)}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Log Completion
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}

          <p className="text-[11px] text-muted-foreground text-center max-w-lg mx-auto pb-4">
            Screening recommendations are based on WHO, CDC, and Indian NHM guidelines for average-risk individuals.
            If you have specific risk factors, consult your doctor for a personalized schedule.
          </p>
        </>
      )}

      {/* Log Screening Modal */}
      {logModalOpen && selectedGuidelineId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-2xl shadow-xl border overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold">Log Screening</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setLogModalOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <form onSubmit={handleLogScreening} className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Date Completed</label>
                <input
                  type="date"
                  required
                  value={completionDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Result / Notes (Optional)</label>
                <textarea
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="e.g., Normal, requires follow-up, etc."
                  rows={3}
                  className="w-full p-3 text-sm rounded-lg border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-none"
                />
              </div>
              <Button type="submit" className="w-full h-10 rounded-xl font-bold" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Record'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
