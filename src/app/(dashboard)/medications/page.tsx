'use client';

import React, { useState, useEffect } from 'react';
import {
  Pill, Clock, CheckCircle2, XCircle, AlertTriangle,
  Plus, ChevronDown, Sun, Sunrise, Sunset, Moon, Flame,
  Pencil, Trash2,
  ShieldAlert, Loader2, X, Bell, Package, RefreshCcw, CalendarRange
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { useMedicationStore, useProfileStore, useActivityStore, useMedicationInventoryStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { TimeOfDay, Medication, MedicationLog } from '@/lib/types';
import Image from 'next/image';
import { formatProfileName } from '@/lib/utils';

const COMMON_MEDICINES = [
  "Dolo 650", "Paracetamol 500mg", "Telma 40", "Pan 40", 
  "Metformin 500mg", "Thyronorm 50mcg", "Allegra 120mg", 
  "Amlodipine 5mg", "Atorvastatin 10mg", "Azithromycin 500mg", 
  "Calpol 500mg", "Cetirizine 10mg", "Ecosprin 75", 
  "Pantocid DSR", "Shelcal 500", "Other"
];

const COMMON_DOSAGES = [
  "1 Tablet", "1/2 Tablet", "2 Tablets", "1 Capsule", 
  "5 ml", "10 ml", "15 ml", "1 Sachet", "1 Drop", "2 Drops", "Other"
];

const COMMON_PURPOSES = [
  "Fever & Pain", "Blood Pressure", "Diabetes", "Acidity / GERD", 
  "Thyroid", "Cholesterol", "Allergies", "Antibiotic", 
  "Calcium / Vitamins", "Heart Health", "Other"
];

const timeIcons: Record<TimeOfDay, { icon: React.ElementType; label: string; color: string }> = {
  morning: { icon: Sunrise, label: 'Morning', color: '#F59E0B' },
  afternoon: { icon: Sun, label: 'Afternoon', color: '#2563EB' },
  evening: { icon: Sunset, label: 'Evening', color: '#8B5CF6' },
  night: { icon: Moon, label: 'Night', color: '#14B8A6' },
};

function MedicineCard({
  medication, logs, onToggle, onEdit, onDelete
}: {
  medication: Medication;
  logs: any[];
  onToggle: (medId: string, timeOfDay: TimeOfDay) => void;
  onEdit?: (medication: Medication) => void;
  onDelete?: (medId: string) => void;
}) {
  const { getInventory, refill } = useMedicationInventoryStore();
  const inventory = getInventory(medication.id);

  return (
    <Card className="card-healthcare relative overflow-hidden">
      {inventory?.remindersEnabled && (
        <div className="absolute top-0 right-0 p-1.5 bg-primary/10 rounded-bl-lg">
          <Bell className="w-3.5 h-3.5 text-primary" />
        </div>
      )}
      <CardContent className="p-4">
        <div className="flex items-start justify-between pr-4">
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
          <div className="flex flex-col gap-1">
            {onEdit && (
              <Button variant="ghost" size="icon" onClick={() => onEdit(medication)} className="h-6 w-6 text-muted-foreground hover:text-foreground">
                <Pencil className="w-3.5 h-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button variant="ghost" size="icon" onClick={() => onDelete(medication.id)} className="h-6 w-6 text-muted-foreground hover:text-red-600">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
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

        {inventory && (
          <div className={cn(
            "mt-4 pt-3 border-t flex items-center justify-between",
            inventory.remainingPills <= inventory.refillThreshold ? "text-red-600" : "text-muted-foreground"
          )}>
            <div className="flex items-center gap-1.5 text-xs">
              <Package className="w-4 h-4" />
              <span className="font-medium">
                {inventory.remainingPills} pills left
              </span>
            </div>
            {inventory.remainingPills <= inventory.refillThreshold && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-600 px-2 font-semibold"
                onClick={() => {
                  refill(medication.id, inventory.totalPills);
                  toast.success(`Refilled ${inventory.totalPills} pills!`);
                }}
              >
                <RefreshCcw className="w-3.5 h-3.5 mr-1" /> Refill
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function WeeklyAdherenceHeatmap({ profiles, getLogsForProfileAndDate, medications }: any) {
  const [days] = useState(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { date: d.toISOString().split('T')[0], label: d.toLocaleDateString('en-US', { weekday: 'short' }) };
    });
  });

  return (
    <Card className="card-healthcare overflow-hidden mt-6 border-primary/10 bg-primary/5">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <CalendarRange className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">7-Day Adherence Heatmap</h3>
        </div>
        <div className="space-y-4">
          {profiles.map((profile: any) => {
            const profileMeds = medications.filter((m: any) => m.profileId === profile.id && m.active);
            if (profileMeds.length === 0) return null;
            
            return (
              <div key={profile.id} className="flex items-center gap-3">
                <Avatar className="w-6 h-6 border bg-background">
                  <AvatarFallback className="text-[10px] font-medium">
                    {formatProfileName(profile)[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 flex gap-1">
                  {days.map(({ date, label }) => {
                    const logs = getLogsForProfileAndDate(profile.id, date);
                    const totalDoses = profileMeds.reduce((sum: number, m: any) => sum + m.timesOfDay.length, 0);
                    const takenDoses = logs.filter((l: any) => l.status === 'taken').length;
                    
                    let bg = "bg-muted/50 border border-border/50";
                    if (totalDoses > 0) {
                      const pct = takenDoses / totalDoses;
                      if (pct === 1) bg = "bg-[#22C55E]";
                      else if (pct > 0) bg = "bg-[#F59E0B]";
                      else if (date !== new Date().toISOString().split('T')[0]) bg = "bg-[#9CA3AF]";
                    }
                    
                    return (
                      <div key={date} className="flex-1 flex flex-col items-center gap-1 group relative">
                        <div className={cn("w-full h-8 rounded-sm transition-all", bg)} />
                        <span className="text-[8px] text-muted-foreground uppercase">{label[0]}</span>
                        
                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-[10px] px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10 transition-opacity">
                          {date}: {takenDoses}/{totalDoses} taken
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function MedicationsPage() {
  const { medications, medicationLogs, logMedication, addMedication, updateMedication, deleteMedication, getAdherenceForProfile, getStreakForProfile, getLogsForProfileAndDate } = useMedicationStore();
  const { profiles } = useProfileStore();
  const [selectedProfileId, setSelectedProfileId] = useState<string>('all');
  const [mounted, setMounted] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [showInteractions, setShowInteractions] = useState(false);
  const [isCheckingInteractions, setIsCheckingInteractions] = useState(false);
  const [interactionResults, setInteractionResults] = useState<any>(null);
  const [newMed, setNewMed] = useState({
    name: '',
    customName: '',
    dosage: '',
    customDosage: '',
    purpose: '',
    customPurpose: '',
    frequency: 'Daily',
    timesOfDay: [] as TimeOfDay[],
    profileId: '',
    totalPills: '',
    refillThreshold: '10',
    pillsPerDose: '1',
    remindersEnabled: true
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
      useMedicationInventoryStore.getState().decrementPills(medId);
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
    } else if (newStatus === 'pending' || newStatus === 'skipped') {
      useMedicationInventoryStore.getState().incrementPills(medId);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = newMed.name === 'Other' ? newMed.customName : newMed.name;
    const finalDosage = newMed.dosage === 'Other' ? newMed.customDosage : newMed.dosage;
    const finalPurpose = newMed.purpose === 'Other' ? newMed.customPurpose : newMed.purpose;
    
    if (!finalName || newMed.timesOfDay.length === 0) return;
    
    if (editingMedId) {
      await updateMedication(editingMedId, {
        name: finalName,
        dosage: finalDosage || '1 unit',
        frequency: newMed.frequency,
        timesOfDay: newMed.timesOfDay,
        purpose: finalPurpose,
        profileId: newMed.profileId,
      });
      
      if (newMed.totalPills && Number(newMed.totalPills) > 0) {
        useMedicationInventoryStore.getState().setInventory(editingMedId, {
          totalPills: Number(newMed.totalPills),
          remainingPills: Number(newMed.totalPills),
          refillThreshold: Number(newMed.refillThreshold) || 5,
          pillsPerDose: Number(newMed.pillsPerDose) || 1,
          remindersEnabled: newMed.remindersEnabled
        });
      }
      toast.success('Medication updated successfully');
    } else {
      const tempId = `med-${Date.now()}`;
      await addMedication({
        id: tempId,
        profileId: newMed.profileId,
        name: finalName,
        dosage: finalDosage || '1 unit',
        frequency: newMed.frequency,
        timesOfDay: newMed.timesOfDay,
        purpose: finalPurpose,
        active: true,
        startDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      
      if (newMed.totalPills && Number(newMed.totalPills) > 0) {
        useMedicationInventoryStore.getState().setInventory(tempId, {
          totalPills: Number(newMed.totalPills),
          remainingPills: Number(newMed.totalPills),
          refillThreshold: Number(newMed.refillThreshold) || 5,
          pillsPerDose: Number(newMed.pillsPerDose) || 1,
          remindersEnabled: newMed.remindersEnabled
        });
      }
      toast.success('Medication added successfully');
    }
    
    setIsAdding(false);
    setEditingMedId(null);
    setNewMed({
      name: '',
      customName: '',
      dosage: '',
      customDosage: '',
      purpose: '',
      customPurpose: '',
      frequency: 'Daily',
      timesOfDay: [],
      profileId: profiles[0]?.id || '',
      totalPills: '',
      refillThreshold: '10',
      pillsPerDose: '1',
      remindersEnabled: true
    });
  };

  const handleEdit = (med: Medication) => {
    const inventory = useMedicationInventoryStore.getState().getInventory(med.id);
    const isNameCommon = COMMON_MEDICINES.includes(med.name);
    const isDosageCommon = COMMON_DOSAGES.includes(med.dosage || '');
    const isPurposeCommon = COMMON_PURPOSES.includes(med.purpose || '');

    setNewMed({
      name: isNameCommon ? med.name : 'Other',
      customName: isNameCommon ? '' : med.name,
      dosage: isDosageCommon ? (med.dosage || '') : 'Other',
      customDosage: isDosageCommon ? '' : (med.dosage || ''),
      purpose: isPurposeCommon ? (med.purpose || '') : 'Other',
      customPurpose: isPurposeCommon ? '' : (med.purpose || ''),
      frequency: med.frequency || 'Daily',
      timesOfDay: med.timesOfDay,
      profileId: med.profileId,
      totalPills: inventory ? String(inventory.totalPills) : '',
      refillThreshold: inventory ? String(inventory.refillThreshold) : '10',
      pillsPerDose: inventory ? String(inventory.pillsPerDose) : '1',
      remindersEnabled: inventory ? inventory.remindersEnabled : true
    });
    setEditingMedId(med.id);
    setIsAdding(true);
  };

  const handleDelete = async (medId: string) => {
    if (confirm('Are you sure you want to delete this medication?')) {
      await deleteMedication(medId);
      toast.success('Medication deleted');
    }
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
        <div className="h-1" style={{ background: overallAdherence >= 80 ? 'linear-gradient(90deg, #22C55E, #14B8A6)' : overallAdherence > 0 ? 'linear-gradient(90deg, #F59E0B, #FCD34D)' : 'linear-gradient(90deg, #9CA3AF, #D1D5DB)' }} />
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
                  stroke={overallAdherence >= 80 ? '#22C55E' : overallAdherence >= 50 ? '#F59E0B' : '#9CA3AF'}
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
      
      {/* 7-Day Adherence Heatmap */}
      <WeeklyAdherenceHeatmap 
        profiles={filteredProfiles} 
        getLogsForProfileAndDate={getLogsForProfileAndDate} 
        medications={medications} 
      />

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
              <span className="flex items-center gap-2"><Pill className="w-4 h-4 text-primary" /> {editingMedId ? 'Edit Medicine' : 'Add New Medicine'}</span>
              <button onClick={() => { setIsAdding(false); setEditingMedId(null); }} className="text-muted-foreground hover:text-foreground">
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
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground block">Medicine Name</label>
                    <Select
                      value={newMed.name}
                      onValueChange={val => setNewMed({...newMed, name: val || ''})}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select medicine" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_MEDICINES.map(m => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {newMed.name === 'Other' && (
                      <Input 
                        placeholder="Please specify medicine name" 
                        value={newMed.customName}
                        onChange={e => setNewMed({...newMed, customName: e.target.value})}
                        required
                        className="mt-2 h-9"
                      />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground block">Dosage</label>
                    <Select
                      value={newMed.dosage}
                      onValueChange={val => setNewMed({...newMed, dosage: val || ''})}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select dosage" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_DOSAGES.map(d => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {newMed.dosage === 'Other' && (
                      <Input 
                        placeholder="Please specify dosage" 
                        value={newMed.customDosage}
                        onChange={e => setNewMed({...newMed, customDosage: e.target.value})}
                        className="mt-2 h-9"
                      />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground block">Purpose</label>
                    <Select
                      value={newMed.purpose}
                      onValueChange={val => setNewMed({...newMed, purpose: val || ''})}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select purpose" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_PURPOSES.map(p => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {newMed.purpose === 'Other' && (
                      <Input 
                        placeholder="Please specify purpose" 
                        value={newMed.customPurpose}
                        onChange={e => setNewMed({...newMed, customPurpose: e.target.value})}
                        className="mt-2 h-9"
                      />
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Frequency</label>
                    <Select
                      value={newMed.frequency}
                      onValueChange={val => setNewMed({...newMed, frequency: val || ''})}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Daily">Daily</SelectItem>
                        <SelectItem value="Twice Daily">Twice Daily</SelectItem>
                        <SelectItem value="Thrice Daily">Thrice Daily</SelectItem>
                        <SelectItem value="Weekly">Weekly</SelectItem>
                        <SelectItem value="As Needed">As Needed</SelectItem>
                        <SelectItem value="Every 4 Hours">Every 4 Hours</SelectItem>
                        <SelectItem value="Every 6 Hours">Every 6 Hours</SelectItem>
                        <SelectItem value="Every 8 Hours">Every 8 Hours</SelectItem>
                        <SelectItem value="Every 12 Hours">Every 12 Hours</SelectItem>
                      </SelectContent>
                    </Select>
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

                <div className="pt-2 border-t">
                  <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Inventory & Refills (Optional)
                  </h4>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-medium text-muted-foreground mb-1 block">Total Pills</label>
                      <Input 
                        type="number"
                        min="0"
                        placeholder="e.g. 30" 
                        value={newMed.totalPills}
                        onChange={e => setNewMed({...newMed, totalPills: e.target.value})}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-medium text-muted-foreground mb-1 block">Low Alert At</label>
                      <Input 
                        type="number"
                        min="0"
                        placeholder="e.g. 5" 
                        value={newMed.refillThreshold}
                        onChange={e => setNewMed({...newMed, refillThreshold: e.target.value})}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-medium text-muted-foreground mb-1 block">Pills Per Dose</label>
                      <Input 
                        type="number"
                        min="0"
                        placeholder="e.g. 1" 
                        value={newMed.pillsPerDose}
                        onChange={e => setNewMed({...newMed, pillsPerDose: e.target.value})}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/10 rounded-lg mt-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">Smart Reminders</p>
                      <p className="text-[10px] text-muted-foreground">Send SMS & Push notifications when dose is due</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewMed({...newMed, remindersEnabled: !newMed.remindersEnabled})}
                    className={cn(
                      "w-10 h-5 rounded-full transition-colors relative",
                      newMed.remindersEnabled ? "bg-primary" : "bg-muted"
                    )}
                  >
                    <div className={cn(
                      "absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform",
                      newMed.remindersEnabled ? "left-5" : "left-0.5"
                    )} />
                  </button>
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
                    onEdit={handleEdit}
                    onDelete={handleDelete}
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
