'use client';

import React, { useState, useEffect } from 'react';
import {
  Pill, Clock, CheckCircle2, XCircle, AlertTriangle,
  Plus, ChevronDown, Sun, Sunrise, Sunset, Moon, Flame,
  ShieldAlert, Loader2, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { useMedicationStore, useProfileStore, useActivityStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { TimeOfDay, Medication, MedicationLog } from '@/lib/types';
import Image from 'next/image';
import { formatProfileName } from '@/lib/utils';

const timeIcons: Record<TimeOfDay, { icon: React.ElementType; label: string; color: string }> = {
  morning: { icon: Sunrise, label: 'Morning', color: '#F59E0B' },
  afternoon: { icon: Sun, label: 'Afternoon', color: '#2563EB' },
  evening: { icon: Sunset, label: 'Evening', color: '#8B5CF6' },
  night: { icon: Moon, label: 'Night', color: '#14B8A6' },
};

function MedicineCard({
  medication, logs, onToggle,
}: {
  medication: Medication;
  logs: any[];
  onToggle: (medId: string, timeOfDay: TimeOfDay) => void;
}) {
  return (
    <Card className="card-healthcare">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-foreground">{medication.name}</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              {medication.dosage} · {medication.frequency}
            </p>
            {medication.purpose && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{medication.purpose}</p>
            )}
            {medication.instructions && (
              <p className="text-[11px] text-primary mt-1">📝 {medication.instructions}</p>
            )}
          </div>
        </div>

        <div className="flex gap-2 mt-3">
          {medication.timesOfDay.map((tod) => {
            const { icon: Icon, label, color } = timeIcons[tod];
            const log = logs.find(l => l.timeOfDay === tod);
            const status = log?.status || 'pending';

            return (
              <button
                key={tod}
                onClick={() => onToggle(medication.id, tod)}
                className={cn(
                  'flex-1 flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-all touch-target',
                  status === 'taken'
                    ? 'bg-[#22C55E]/10 border-[#22C55E]/30'
                    : status === 'missed'
                    ? 'bg-[#EF4444]/10 border-[#EF4444]/30'
                    : 'bg-muted/30 border-border hover:bg-muted/60'
                )}
              >
                <Icon className="w-4 h-4" style={{ color: status === 'taken' ? '#22C55E' : status === 'missed' ? '#EF4444' : color }} />
                <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
                {status === 'taken' && <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />}
                {status === 'missed' && <XCircle className="w-3.5 h-3.5 text-[#EF4444]" />}
                {status === 'pending' && <Clock className="w-3.5 h-3.5 text-muted-foreground" />}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function MedicationsPage() {
  const { medications, medicationLogs, logMedication, getAdherenceForProfile, getStreakForProfile } = useMedicationStore();
  const { profiles } = useProfileStore();
  const [selectedProfileId, setSelectedProfileId] = useState<string>('all');
  const [mounted, setMounted] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [showInteractions, setShowInteractions] = useState(false);
  const [isCheckingInteractions, setIsCheckingInteractions] = useState(false);
  const [interactionResults, setInteractionResults] = useState<any>(null);
  const [newMed, setNewMed] = useState({
    name: '',
    dosage: '',
    frequency: 'Daily',
    purpose: '',
    timesOfDay: [] as TimeOfDay[],
    profileId: ''
  });
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => { 
    setMounted(true); 
    if (profiles.length > 0) {
      setNewMed(prev => ({ ...prev, profileId: profiles[0].id }));
    }
  }, [profiles]);

  const handleToggle = (medId: string, timeOfDay: TimeOfDay) => {
    const med = medications.find(m => m.id === medId);
    if (!med) return;
    const existingLog = medicationLogs.find(
      l => l.medicationId === medId && l.date === today && l.timeOfDay === timeOfDay
    );
    const newStatus = existingLog?.status === 'taken' ? 'pending' : 'taken';
    logMedication(medId, med.profileId, newStatus as any, today);
    
    if (newStatus === 'taken') {
      const streak = getStreakForProfile(med.profileId);
      
      // Dispatch Activity
      const p = profiles.find(p => p.id === med.profileId);
      const profileName = p ? formatProfileName(p) : 'Family member';
      useActivityStore.getState().addActivity({
        id: crypto.randomUUID(),
        familyId: '', // Added by backend or ignored
        profileId: med.profileId,
        type: 'medicine-logged',
        title: `${profileName} took ${med.name}`,
        description: `Dose logged for ${timeOfDay}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      if (streak > 0 && streak % 3 === 0) {
        toast.success(`🔥 ${streak} Day Streak! Keep it up!`);
      } else {
        toast.success('Dose logged! Great job.');
      }
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMed.name || newMed.timesOfDay.length === 0) return;
    
    // We update the store directly
    useMedicationStore.setState(state => ({
      medications: [...state.medications, {
        id: `med-${Date.now()}`,
        profileId: newMed.profileId,
        name: newMed.name,
        dosage: newMed.dosage || '1 unit',
        frequency: newMed.frequency,
        timesOfDay: newMed.timesOfDay,
        purpose: newMed.purpose,
        active: true,
        startDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }]
    }));
    
    setIsAdding(false);
    setNewMed({
      name: '',
      dosage: '',
      frequency: 'Daily',
      purpose: '',
      timesOfDay: [],
      profileId: profiles[0]?.id || ''
    });
  };

  const handleCheckInteractions = async () => {
    const activeMedsList = medications.filter(m => m.active);
    if (activeMedsList.length < 2) {
      toast.error('Need at least 2 active medications to check interactions.');
      return;
    }
    setIsCheckingInteractions(true);
    setShowInteractions(true);
    setInteractionResults(null);
    try {
      const res = await fetch('/api/check-interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medications: activeMedsList.map(m => ({ name: m.name, dosage: m.dosage }))
        }),
      });
      if (!res.ok) throw new Error('Failed to check interactions');
      const data = await res.json();
      setInteractionResults(data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to check drug interactions.');
      setShowInteractions(false);
    } finally {
      setIsCheckingInteractions(false);
    }
  };

  if (!mounted) return <div className="animate-pulse space-y-4"><div className="h-48 bg-muted rounded-xl" /><div className="h-48 bg-muted rounded-xl" /></div>;

  const filteredProfiles = selectedProfileId === 'all'
    ? profiles
    : profiles.filter(p => p.id === selectedProfileId);

  const activeMeds = medications.filter(m => m.active);
  const todaysTaken = medicationLogs.filter(l => l.date === today && l.status === 'taken').length;
  const todaysTotal = activeMeds.reduce((sum, m) => sum + m.timesOfDay.length, 0);
  const overallAdherence = todaysTotal > 0 ? Math.round((todaysTaken / todaysTotal) * 100) : 100;

  const avatarColors = ['#2563EB', '#14B8A6', '#EC4899', '#F59E0B'];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Today's summary */}
      <Card className="card-healthcare overflow-hidden">
        <div className="h-1" style={{ background: overallAdherence >= 80 ? 'linear-gradient(90deg, #22C55E, #14B8A6)' : 'linear-gradient(90deg, #F59E0B, #EF4444)' }} />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">Today&apos;s Medicines</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {todaysTaken} of {todaysTotal} doses logged
              </p>
            </div>
            <div className="relative w-16 h-16">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="3"
                />
                <path
                  d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke={overallAdherence >= 80 ? '#22C55E' : overallAdherence >= 50 ? '#F59E0B' : '#EF4444'}
                  strokeWidth="3"
                  strokeDasharray={`${overallAdherence}, 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-foreground">
                {overallAdherence}%
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
        <button
          onClick={() => setSelectedProfileId('all')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap touch-target',
            selectedProfileId === 'all'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          )}
        >
          All Members
        </button>
        {profiles.map((p, idx) => (
          <button
            key={p.id}
            onClick={() => setSelectedProfileId(p.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap touch-target',
              selectedProfileId === p.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            {formatProfileName(p).split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Add button / form */}
      {!isAdding ? (
        <div className="flex gap-2">
          <Button onClick={() => setIsAdding(true)} variant="outline" className="flex-1 gap-2 h-12 border-dashed bg-primary/5 hover:bg-primary/10 text-primary border-primary/20">
            <Plus className="w-4 h-4" /> Add New Medicine
          </Button>
          {medications.filter(m => m.active).length >= 2 && (
            <Button
              onClick={handleCheckInteractions}
              variant="outline"
              className="gap-2 h-12 border-red-500/20 text-red-600 hover:bg-red-500/5"
              disabled={isCheckingInteractions}
            >
              {isCheckingInteractions ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
              Check Interactions
            </Button>
          )}
        </div>
      ) : (
        <Card className="card-healthcare border-primary/20 shadow-md animate-in slide-in-from-top-4">
          <CardHeader className="pb-3 border-b border-border bg-muted/20">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2"><Pill className="w-4 h-4 text-primary" /> Add New Medicine</span>
              <button onClick={() => setIsAdding(false)} className="text-muted-foreground hover:text-foreground">
                <XCircle className="w-4 h-4" />
              </button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">For whom?</label>
                  <div className="flex flex-wrap gap-2">
                    {profiles.map(p => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setNewMed({...newMed, profileId: p.id})}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                          newMed.profileId === p.id 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        )}
                      >
                        {formatProfileName(p)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Medicine Name</label>
                    <Input 
                      placeholder="e.g. Telma 40" 
                      value={newMed.name}
                      onChange={e => setNewMed({...newMed, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Dosage</label>
                    <Input 
                      placeholder="e.g. 1 Tablet" 
                      value={newMed.dosage}
                      onChange={e => setNewMed({...newMed, dosage: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Purpose</label>
                    <Input 
                      placeholder="e.g. Blood Pressure" 
                      value={newMed.purpose}
                      onChange={e => setNewMed({...newMed, purpose: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Frequency</label>
                    <Input 
                      placeholder="e.g. Daily" 
                      value={newMed.frequency}
                      onChange={e => setNewMed({...newMed, frequency: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Times of Day</label>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(timeIcons) as TimeOfDay[]).map(tod => {
                      const isSelected = newMed.timesOfDay.includes(tod);
                      const { icon: Icon, label, color } = timeIcons[tod];
                      return (
                        <button
                          type="button"
                          key={tod}
                          onClick={() => {
                            if (isSelected) setNewMed({...newMed, timesOfDay: newMed.timesOfDay.filter(t => t !== tod)});
                            else setNewMed({...newMed, timesOfDay: [...newMed.timesOfDay, tod]});
                          }}
                          className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                            isSelected 
                              ? "bg-primary/10 border-primary/30 text-primary" 
                              : "bg-transparent border-border text-muted-foreground hover:border-primary/30"
                          )}
                        >
                          <Icon className="w-3.5 h-3.5" style={{ color: isSelected ? undefined : color }} />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={!newMed.name || newMed.timesOfDay.length === 0}>
                Save Medicine
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Medications by profile */}
      {filteredProfiles.map((profile, pIdx) => {
        const profileMeds = activeMeds.filter(m => m.profileId === profile.id);
        if (profileMeds.length === 0) return null;
        const adherence = getAdherenceForProfile(profile.id);
        const streak = getStreakForProfile(profile.id);
        const initials = formatProfileName(profile).split(' ').map(n => n[0]).join('');

        return (
          <div key={profile.id} className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar className="w-8 h-8">
                <AvatarFallback
                  className="text-xs font-semibold text-white"
                  style={{ backgroundColor: avatarColors[pIdx % avatarColors.length] }}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{formatProfileName(profile)}</h3>
                  {streak > 0 && (
                    <Badge variant="secondary" className="px-1.5 py-0 bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 border-orange-200 dark:border-orange-900 rounded-sm">
                      <Flame className="w-3 h-3 mr-1" />
                      {streak} Day Streak
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {profileMeds.length} medicine{profileMeds.length !== 1 ? 's' : ''} · {adherence}% adherence
                </p>
              </div>
              {adherence < 80 && (
                <Badge variant="destructive" className="text-[10px] ml-auto">
                  <AlertTriangle className="w-3 h-3 mr-1" /> Low
                </Badge>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {profileMeds.map((med) => {
                const todayLogs = medicationLogs.filter(
                  l => l.medicationId === med.id && l.date === today
                );
                return (
                  <MedicineCard
                    key={med.id}
                    medication={med}
                    logs={todayLogs}
                    onToggle={handleToggle}
                  />
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Drug Interaction Modal */}
      {showInteractions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-lg max-h-[80vh] overflow-y-auto shadow-2xl animate-in zoom-in-95">
            <CardHeader className="flex flex-col border-b pb-4 sticky top-0 bg-card z-10 p-0 overflow-hidden">
              <div className="relative w-full h-32 md:h-40 bg-muted/20">
                <Image 
                  src="/images/platform/medications_ai.png" 
                  alt="AI Drug Interaction Analysis" 
                  fill 
                  className="object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
                <button onClick={() => setShowInteractions(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground bg-card/50 backdrop-blur-sm rounded-full p-1 border">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="px-6 pt-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-red-500" />
                  Drug Interaction Report
                </CardTitle>
              </div>
              <button onClick={() => setShowInteractions(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {isCheckingInteractions ? (
                <div className="py-12 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Analyzing drug interactions...</p>
                </div>
              ) : interactionResults ? (
                <>
                  {/* Overall Risk */}
                  <div className={cn(
                    "p-4 rounded-xl border text-center",
                    interactionResults.overallRisk === 'high' ? "bg-red-500/5 border-red-500/20" :
                      interactionResults.overallRisk === 'moderate' ? "bg-amber-500/5 border-amber-500/20" :
                        "bg-green-500/5 border-green-500/20"
                  )}>
                    <Badge className={cn(
                      "text-xs uppercase mb-2",
                      interactionResults.overallRisk === 'high' ? "bg-red-500/10 text-red-600" :
                        interactionResults.overallRisk === 'moderate' ? "bg-amber-500/10 text-amber-600" :
                          "bg-green-500/10 text-green-600"
                    )}>
                      Overall Risk: {interactionResults.overallRisk}
                    </Badge>
                    <p className="text-sm text-foreground mt-1">{interactionResults.summary}</p>
                    <p className="text-xs text-muted-foreground mt-2">{interactionResults.safeCount} safe combination{interactionResults.safeCount !== 1 ? 's' : ''}</p>
                  </div>

                  {/* Individual Interactions */}
                  {interactionResults.interactions && interactionResults.interactions.length > 0 ? (
                    <div className="space-y-3">
                      {interactionResults.interactions.map((int: any, i: number) => (
                        <Card key={i} className={cn(
                          "border",
                          int.severity === 'contraindicated' || int.severity === 'severe' ? "border-red-500/30 bg-red-500/5" :
                            int.severity === 'moderate' ? "border-amber-500/30 bg-amber-500/5" :
                              "border-blue-500/30 bg-blue-500/5"
                        )}>
                          <CardContent className="p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold text-foreground">{int.drug1} ↔ {int.drug2}</p>
                              <Badge variant="outline" className={cn(
                                "text-[10px] uppercase",
                                int.severity === 'contraindicated' || int.severity === 'severe' ? "text-red-600 border-red-300" :
                                  int.severity === 'moderate' ? "text-amber-600 border-amber-300" :
                                    "text-blue-600 border-blue-300"
                              )}>
                                {int.severity}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{int.description}</p>
                            <div className="p-2 bg-muted/50 rounded-lg">
                              <p className="text-xs font-medium text-foreground">💡 {int.recommendation}</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center">
                      <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2" />
                      <p className="font-semibold text-foreground">No Interactions Found!</p>
                      <p className="text-xs text-muted-foreground mt-1">All your medications appear safe to take together.</p>
                    </div>
                  )}

                  <p className="text-[10px] text-muted-foreground text-center italic">
                    {interactionResults.disclaimer}
                  </p>
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>
      )}

    </div>
  );
}
