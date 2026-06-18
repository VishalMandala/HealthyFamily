'use client';

import React, { useState, useEffect } from 'react';
import { useProfileStore, useDischargeStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Upload, Loader2, AlertTriangle, CheckCircle2, Pill, CalendarDays,
  ClipboardList, ShieldAlert, Utensils, Activity, ChevronDown, ChevronUp,
  FileHeart, Clock, Heart
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { DischargeCareplan } from '@/lib/types';
import Image from 'next/image';

export default function DischargeCare() {
  const { profiles } = useProfileStore();
  const { carePlans, addCarePlan, initialize } = useDischargeStore();
  const [mounted, setMounted] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  const [activePlan, setActivePlan] = useState<DischargeCareplan | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    initialize();
  }, []);

  useEffect(() => {
    if (carePlans.length > 0 && !activePlan) {
      setActivePlan(carePlans[carePlans.length - 1]);
    }
  }, [carePlans]);

  const handleScanDischarge = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const profileId = profiles[0]?.id;
    if (!profileId) {
      toast.error('Please create a family member profile first.');
      return;
    }

    setIsScanning(true);
    toast.info('Analyzing discharge summary... This may take a moment.', { id: 'discharge-scan' });

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result?.toString() || '';

        const res = await fetch('/api/analyze-discharge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64Data,
            mimeType: file.type,
          }),
        });

        if (!res.ok) throw new Error('Analysis failed');
        const data = await res.json();

        const plan: DischargeCareplan = {
          id: `dc-${Date.now()}`,
          profileId,
          diagnosis: data.diagnosis,
          procedureDone: data.procedureDone,
          dischargeDate: data.dischargeDate,
          carePlan: data.carePlan || [],
          medications: data.medications || [],
          emergencySigns: data.emergencySigns || [],
          followUpDate: data.followUpDate,
          followUpDoctor: data.followUpDoctor,
          dietaryAdvice: data.dietaryAdvice,
          activityRestrictions: data.activityRestrictions,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        await addCarePlan(plan);
        setActivePlan(plan);
        toast.success('Care plan generated successfully!', { id: 'discharge-scan' });
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toast.error(err.message || 'Failed to analyze discharge summary.', { id: 'discharge-scan' });
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!mounted) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 lg:pb-8 animate-fade-in">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-muted/20 border border-primary/10 flex flex-col md:flex-row items-center gap-6 p-6 shadow-sm">
        <div className="w-full h-40 md:w-48 md:h-40 relative flex-shrink-0 rounded-2xl overflow-hidden shadow-inner">
          <Image 
            src="/images/platform/discharge_home.png" 
            alt="Hospital to Home Transition" 
            fill 
            className="object-cover"
          />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Heart className="w-7 h-7 text-rose-500" />
            Post-Discharge Care
          </h1>
          <p className="text-muted-foreground mt-2 max-w-lg">
            Upload a discharge summary → Get a day-by-day home care plan in plain English.
          </p>
          <div className="mt-4 flex items-center gap-4">
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              ref={fileInputRef}
              onChange={handleScanDischarge}
            />
            <Button
              className="gap-2"
              disabled={isScanning}
              onClick={() => fileInputRef.current?.click()}
            >
              {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {isScanning ? 'Analyzing...' : 'Upload Discharge Summary'}
            </Button>
          </div>
        </div>
      </div>

      {!activePlan ? (
        <Card className="card-healthcare">
          <CardContent className="py-16 text-center">
            <FileHeart className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Care Plans Yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              Upload a hospital discharge summary and our AI will generate a clear, day-by-day home care plan that anyone in your family can follow.
            </p>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
            >
              <Upload className="w-4 h-4" /> Upload Your First Discharge Summary
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Diagnosis & Procedure */}
          <Card className="card-healthcare overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-rose-500 via-pink-500 to-purple-500" />
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-primary" />
                {activePlan.diagnosis}
              </CardTitle>
              {activePlan.procedureDone && (
                <CardDescription className="text-sm">Procedure: {activePlan.procedureDone}</CardDescription>
              )}
              {activePlan.dischargeDate && (
                <CardDescription className="text-xs">Discharged: {new Date(activePlan.dischargeDate).toLocaleDateString()}</CardDescription>
              )}
            </CardHeader>
          </Card>

          {/* 🚨 Emergency Signs */}
          {activePlan.emergencySigns.length > 0 && (
            <Card className="border-red-500/30 bg-red-500/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-red-600">
                  <ShieldAlert className="w-5 h-5" />
                  🚨 GO TO THE ER IMMEDIATELY IF...
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {activePlan.emergencySigns.map((sign, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400 font-medium">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      {sign}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Day-by-Day Care Plan */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Day-by-Day Care Plan
            </h2>
            {activePlan.carePlan
              .sort((a, b) => a.day - b.day)
              .map((day) => {
                const isExpanded = expandedDay === day.day;
                return (
                  <Card key={day.day} className="card-healthcare overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
                      onClick={() => setExpandedDay(isExpanded ? null : day.day)}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm",
                          day.day <= 3 ? "bg-rose-500/10 text-rose-600" :
                            day.day <= 7 ? "bg-amber-500/10 text-amber-600" :
                              "bg-green-500/10 text-green-600"
                        )}>
                          D{day.day}
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-foreground">Day {day.day}</p>
                          <p className="text-xs text-muted-foreground">
                            {day.tasks.length} task{day.tasks.length !== 1 ? 's' : ''}
                            {day.warnings && day.warnings.length > 0 && ` • ${day.warnings.length} warning${day.warnings.length !== 1 ? 's' : ''}`}
                          </p>
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                    {isExpanded && (
                      <div className="px-4 pb-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <Separator />
                        <div className="space-y-2">
                          {day.tasks.map((task, i) => (
                            <div key={i} className="flex items-start gap-2 text-sm text-foreground">
                              <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                              {task}
                            </div>
                          ))}
                        </div>
                        {day.warnings && day.warnings.length > 0 && (
                          <div className="mt-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 space-y-1.5">
                            {day.warnings.map((w, i) => (
                              <div key={i} className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                {w}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
          </div>

          {/* Medications */}
          {activePlan.medications.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Pill className="w-5 h-5 text-blue-500" />
                Prescribed Medications
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {activePlan.medications.map((med, i) => (
                  <Card key={i} className="card-healthcare">
                    <CardContent className="p-4">
                      <h4 className="font-semibold text-foreground text-sm">{med.name}</h4>
                      <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                        <p><span className="font-medium text-foreground">Dosage:</span> {med.dosage}</p>
                        <p><span className="font-medium text-foreground">Frequency:</span> {med.frequency}</p>
                        <p><span className="font-medium text-foreground">Duration:</span> {med.duration}</p>
                      </div>
                      <Separator className="my-2" />
                      <p className="text-xs text-muted-foreground italic">{med.purpose}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Diet & Activity */}
          <div className="grid gap-4 sm:grid-cols-2">
            {activePlan.dietaryAdvice && (
              <Card className="card-healthcare">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-amber-500" />
                    Diet Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{activePlan.dietaryAdvice}</p>
                </CardContent>
              </Card>
            )}
            {activePlan.activityRestrictions && (
              <Card className="card-healthcare">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4 text-purple-500" />
                    Activity Restrictions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{activePlan.activityRestrictions}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Follow Up */}
          {(activePlan.followUpDate || activePlan.followUpDoctor) && (
            <Card className="card-healthcare border-primary/20 bg-primary/5">
              <CardContent className="p-4 flex items-center gap-4">
                <CalendarDays className="w-8 h-8 text-primary flex-shrink-0" />
                <div>
                  <p className="font-semibold text-sm text-foreground">Follow-up Appointment</p>
                  {activePlan.followUpDate && (
                    <p className="text-sm text-muted-foreground">Date: {new Date(activePlan.followUpDate).toLocaleDateString()}</p>
                  )}
                  {activePlan.followUpDoctor && (
                    <p className="text-sm text-muted-foreground">Doctor: {activePlan.followUpDoctor}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Disclaimer */}
          <p className="text-[11px] text-muted-foreground text-center max-w-lg mx-auto">
            This AI-generated care plan is for informational purposes only. It does not replace your doctor's specific instructions.
            Always follow your discharge papers and consult your healthcare provider for any concerns.
          </p>
        </>
      )}
    </div>
  );
}
