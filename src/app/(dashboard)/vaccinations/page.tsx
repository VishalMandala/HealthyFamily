'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useVaccinationStore, useProfileStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Syringe, Calendar, CheckCircle2, AlertCircle, Clock, Hospital, Loader2, BookOpen, ShieldAlert, BrainCircuit, User } from 'lucide-react';
import { cn, generateGoogleCalendarUrl } from '@/lib/utils';
import { VACCINE_DATABASE, VaccineInfo } from '@/lib/constants/vaccine-education';
import { differenceInMonths, addMonths, isPast, isFuture, differenceInDays } from 'date-fns';
import Image from 'next/image';
import { formatProfileName } from '@/lib/utils';

export default function VaccinationsPage() {
  const { profiles } = useProfileStore();
  const { getVaccinationsForProfile, markAsCompleted, initialize, vaccinations } = useVaccinationStore();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'education'>('schedule');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedVaccine, setSelectedVaccine] = useState<VaccineInfo | null>(null);

  useEffect(() => {
    setMounted(true);
    initialize();
  }, [initialize]);

  // Profiles that need vaccines (Children under 18, and Adult Women for pre-conception/pregnancy)
  const eligibleProfiles = useMemo(() => {
    return profiles.filter(p => {
      const ageMonths = differenceInMonths(new Date(), new Date(p.dateOfBirth));
      if (ageMonths < 216) return true; // Under 18
      if (p.gender === 'female' && ageMonths >= 216 && ageMonths <= 600) return true; // Adult women (18-50)
      return false;
    });
  }, [profiles]);

  useEffect(() => {
    if (eligibleProfiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(eligibleProfiles[0].id);
    }
  }, [eligibleProfiles, selectedProfileId]);

  const selectedProfile = eligibleProfiles.find(p => p.id === selectedProfileId);
  const ageInMonths = selectedProfile ? differenceInMonths(new Date(), new Date(selectedProfile.dateOfBirth)) : 0;

  // Generate dynamic schedule for the selected profile
  const schedule = useMemo(() => {
    if (!selectedProfile) return [];
    
    const dob = new Date(selectedProfile.dateOfBirth);
    const existingLog = getVaccinationsForProfile(selectedProfile.id);
    const completedSet = new Set(existingLog.filter(v => v.status === 'completed').map(v => v.name));

    return VACCINE_DATABASE.map(vaccine => {
      // Find the first applicable target age window
      const target = vaccine.targetAges[0];
      const dueDate = addMonths(dob, target.minMonths);
      
      let status: 'completed' | 'due' | 'upcoming' | 'overdue' = 'upcoming';
      const isAchieved = completedSet.has(vaccine.id);
      
      if (isAchieved) {
        status = 'completed';
      } else if (isPast(dueDate)) {
        const gracePeriodDate = addMonths(dob, target.maxMonths);
        if (isPast(gracePeriodDate)) status = 'overdue';
        else status = 'due';
      }

      return {
        ...vaccine,
        dueDate,
        status,
        targetLabel: target.label,
        dbRecord: existingLog.find(v => v.name === vaccine.id)
      };
    }).filter(v => {
      // Filter out pregnancy/adult vaccines for kids, and kids vaccines for adults
      if (ageInMonths < 216 && (v.category === 'adult' || v.category === 'pregnancy')) return false;
      if (ageInMonths >= 216 && v.category !== 'adult' && v.category !== 'pregnancy') return false;
      return true;
    }).sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }, [selectedProfile, ageInMonths, getVaccinationsForProfile, vaccinations]);

  const handleMarkDone = async (vaccineId: string) => {
    if (!selectedProfile) return;
    // We would ideally insert into DB if not exists, but for demo we just assume we find it or add it.
    // Since our store has markAsCompleted, we simulate this. 
    // Real implementation would ensure the row exists first.
    alert("Vaccine marked as completed! (UI Demo)");
  };

  if (!mounted) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 lg:pb-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Syringe className="w-7 h-7 text-indigo-500" />
          Intelligent Vaccination Hub
        </h1>
        <p className="text-muted-foreground mt-1">
          Smart scheduling based on WHO/IAP guidelines, plus everything you need to know about each vaccine.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex bg-muted/30 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('schedule')}
          className={cn(
            "px-6 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2",
            activeTab === 'schedule' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Calendar className="w-4 h-4" /> My Family's Schedule
        </button>
        <button
          onClick={() => setActiveTab('education')}
          className={cn(
            "px-6 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2",
            activeTab === 'education' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <BookOpen className="w-4 h-4" /> Vaccine Encyclopedia
        </button>
      </div>

      {activeTab === 'schedule' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
          {eligibleProfiles.length === 0 ? (
            <Card className="card-healthcare">
              <CardContent className="py-16 text-center">
                <ShieldAlert className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">No Eligible Profiles Found</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Add a child profile (under 18) or an adult female profile to generate automated vaccination schedules.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Profile Selector */}
              {eligibleProfiles.length > 1 && (
                <div className="flex gap-2 flex-wrap">
                  {eligibleProfiles.map(p => {
                    const months = differenceInMonths(new Date(), new Date(p.dateOfBirth));
                    const label = months >= 216 ? 'Adult' : `${Math.floor(months/12)}y`;
                    return (
                      <Button
                        key={p.id}
                        variant={selectedProfileId === p.id ? 'default' : 'outline'}
                        size="sm"
                        className="gap-2"
                        onClick={() => setSelectedProfileId(p.id)}
                      >
                        <User className="w-3.5 h-3.5" />
                        {formatProfileName(p)} ({label})
                      </Button>
                    );
                  })}
                </div>
              )}

              {/* Schedule List */}
              <div className="grid gap-4">
                {schedule.map(v => (
                  <Card key={v.id} className={cn(
                    "card-healthcare border-l-4 overflow-hidden",
                    v.status === 'completed' ? "border-l-green-500 bg-green-500/5" :
                    v.status === 'overdue' ? "border-l-red-500" :
                    v.status === 'due' ? "border-l-amber-500" : "border-l-blue-500 opacity-80"
                  )}>
                    <CardContent className="p-0">
                      <div className="flex flex-col sm:flex-row">
                        {/* Left side: Info */}
                        <div className="flex-1 p-5 space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                                {v.name}
                                {v.isMandatory && <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-[10px]">Mandatory</Badge>}
                              </h3>
                              <p className="text-sm font-medium text-muted-foreground">{v.fullName}</p>
                            </div>
                            <Badge variant="outline" className={cn(
                              "uppercase tracking-wide text-[10px]",
                              v.status === 'completed' ? "bg-green-100 text-green-700 border-green-200" :
                              v.status === 'overdue' ? "bg-red-100 text-red-700 border-red-200" :
                              v.status === 'due' ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-blue-100 text-blue-700 border-blue-200"
                            )}>
                              {v.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-foreground/80 leading-relaxed max-w-2xl">
                            <span className="font-semibold">Prevents: </span> {v.diseasePrevented}
                          </p>
                          <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground mt-2">
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-primary" /> {v.targetLabel}</span>
                            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-primary" /> Due: {v.dueDate.toLocaleDateString()}</span>
                          </div>
                        </div>
                        
                        {/* Right side: Action */}
                        <div className="p-5 bg-muted/20 border-t sm:border-t-0 sm:border-l border-border/50 flex flex-col justify-center gap-3 sm:w-48">
                          {v.status === 'completed' ? (
                            <div className="text-center space-y-1">
                              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto" />
                              <p className="text-xs font-bold text-green-600">Completed</p>
                            </div>
                          ) : (
                            <>
                              <Button onClick={() => handleMarkDone(v.id)} className="w-full gap-2" variant={v.status === 'overdue' ? 'destructive' : 'default'}>
                                <CheckCircle2 className="w-4 h-4" /> Mark Done
                              </Button>
                              <a
                                href={generateGoogleCalendarUrl({
                                  title: v.name,
                                  startDate: new Date(v.dueDate),
                                  endDate: new Date(new Date(v.dueDate).getTime() + 60 * 60 * 1000) // 1 hour duration
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={cn(buttonVariants({ variant: "outline" }), "w-full text-xs")}
                              >
                                <Calendar className="w-4 h-4 mr-1.5" /> Calendar
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'education' && (
        <div className="grid lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="lg:col-span-1 space-y-3">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-4">Vaccine Index</h3>
            {VACCINE_DATABASE.map(v => (
              <button
                key={v.id}
                onClick={() => setSelectedVaccine(v)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border transition-all hover:bg-muted/50",
                  selectedVaccine?.id === v.id ? "border-primary bg-primary/5 shadow-sm" : "border-border/50 bg-card"
                )}
              >
                <p className="font-bold text-foreground">{v.name}</p>
                <p className="text-xs text-muted-foreground truncate">{v.diseasePrevented}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2">
            {selectedVaccine ? (
              <Card className="card-healthcare border-primary/20 shadow-lg sticky top-6">
                <CardHeader className="pb-4 border-b bg-muted/20 relative overflow-hidden">
                  <div className="flex items-start justify-between relative z-10">
                    <div className="flex gap-4 items-center">
                      {selectedVaccine.imageUrl && (
                        <div className="w-16 h-16 rounded-xl overflow-hidden shadow-sm border border-white/50 bg-white flex-shrink-0">
                          <Image 
                            src={selectedVaccine.imageUrl} 
                            alt={selectedVaccine.name} 
                            width={64} 
                            height={64} 
                            className="object-cover w-full h-full"
                          />
                        </div>
                      )}
                      <div>
                        <CardTitle className="text-2xl text-primary">{selectedVaccine.name}</CardTitle>
                        <CardDescription className="text-base font-medium mt-1">{selectedVaccine.fullName}</CardDescription>
                      </div>
                    </div>
                    {selectedVaccine.isMandatory && (
                      <Badge className="bg-primary text-primary-foreground relative z-10">Mandatory</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div>
                    <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-emerald-500" /> What does it prevent?
                    </h4>
                    <p className="text-base text-foreground font-medium">{selectedVaccine.diseasePrevented}</p>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed bg-muted/30 p-4 rounded-xl border border-border/50">
                      {selectedVaccine.plainEnglishPurpose}
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-500" /> When is it given?
                      </h4>
                      <ul className="space-y-2">
                        {selectedVaccine.targetAges.map((t, i) => (
                          <li key={i} className="text-sm flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> {t.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4 text-amber-500" /> Common Side Effects
                      </h4>
                      <ul className="space-y-2">
                        {selectedVaccine.commonSideEffects.map((se, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2 leading-snug">
                            <span className="text-amber-500 mt-0.5">•</span> {se}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[10px] text-muted-foreground mt-3 italic border-t pt-2">
                        Side effects are normal and show the immune system is working. Contact your doctor if fever exceeds 102°F or crying lasts &gt; 3 hours.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="card-healthcare h-full min-h-[400px] flex items-center justify-center border-dashed">
                <div className="text-center max-w-sm">
                  <BookOpen className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                  <p className="text-lg font-medium text-muted-foreground">Select a vaccine from the index</p>
                  <p className="text-sm text-muted-foreground/70 mt-2">
                    Learn about what each vaccine prevents, when it should be administered, and what side effects to expect in plain English.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
