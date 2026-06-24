'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Baby, Heart, Scale, Timer, Plus, Stethoscope,
  ChevronRight, ChevronLeft, Footprints, TrendingUp, AlertTriangle,
  BookOpen, Apple, ShieldAlert, CheckCircle2, Clock, Circle, XCircle,
  Sprout, Leaf, Flower, Droplets, Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { usePregnancyStore, useAppointmentStore, useProfileStore } from '@/lib/store';
import {
  PREGNANCY_MILESTONES,
  PREGNANCY_CLINICAL_TESTS,
  PREGNANCY_WEEKLY_EDUCATION,
  PREGNANCY_NUTRITION,
  PREGNANCY_BABY_STAGES,
  PREGNANCY_QUIZ
} from '@/lib/constants';
import { cn, formatProfileName } from '@/lib/utils';
import { format } from 'date-fns';

type TabType = 'overview' | 'baby-growth' | 'medical' | 'nutrition' | 'education' | 'quiz';

export default function PregnancyPage() {
  const { pregnancy } = usePregnancyStore();
  const { appointments } = useAppointmentStore();
  const { profiles } = useProfileStore();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [overrideStageIndex, setOverrideStageIndex] = useState<number | null>(null);
  
  // Quiz State
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [showQuizResult, setShowQuizResult] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  // Hydration Pet State
  const [waterCups, setWaterCups] = useState(0);
  const WATER_GOAL = 10;

  useEffect(() => { setMounted(true); }, []);

  // Find closest baby stage index
  const closestStageIndex = React.useMemo(() => {
    if (!pregnancy) return 0;
    let closestIdx = 0;
    let minDiff = Infinity;
    PREGNANCY_BABY_STAGES.forEach((stage, idx) => {
      const diff = Math.abs(stage.week - pregnancy.currentWeek);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    return closestIdx;
  }, [pregnancy?.currentWeek]);

  if (!mounted) return <div className="animate-pulse"><div className="h-96 bg-muted rounded-xl" /></div>;

  if (!pregnancy) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="p-6 rounded-full bg-[#EC4899]/10 mb-4">
          <Baby className="w-12 h-12 text-[#EC4899]" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Pregnancy Companion</h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-md">
          Track your pregnancy journey week by week. Set your due date to get started.
        </p>
        <Button className="mt-6 gap-2 bg-[#EC4899] hover:bg-[#DB2777]">
          <Plus className="w-4 h-4" /> Set Due Date
        </Button>
      </div>
    );
  }

  const profile = profiles.find(p => p.id === pregnancy.profileId);
  const currentWeek = pregnancy.currentWeek;
  const totalWeeks = 40;
  const progressPercent = Math.round((currentWeek / totalWeeks) * 100);
  const daysRemaining = Math.max(0, Math.round((new Date(pregnancy.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  const currentMilestone = PREGNANCY_MILESTONES.reduce((prev, curr) =>
    Math.abs(curr.week - currentWeek) < Math.abs(prev.week - currentWeek) ? curr : prev
  );

  // Get the closest education entry
  const educationWeeks = Object.keys(PREGNANCY_WEEKLY_EDUCATION).map(Number).sort((a, b) => a - b);
  const closestEducationWeek = educationWeeks.reduce((prev, curr) =>
    Math.abs(curr - currentWeek) < Math.abs(prev - currentWeek) ? curr : prev
  );
  const weeklyEducation = PREGNANCY_WEEKLY_EDUCATION[closestEducationWeek];

  // Clinical tests: upcoming, current, completed
  const upcomingTests = PREGNANCY_CLINICAL_TESTS.filter(t => t.weekRange[0] > currentWeek);
  const currentTests = PREGNANCY_CLINICAL_TESTS.filter(t => currentWeek >= t.weekRange[0] && currentWeek <= t.weekRange[1]);
  const completedTests = PREGNANCY_CLINICAL_TESTS.filter(t => t.weekRange[1] < currentWeek);

  // Nutrition for current trimester
  const currentTrimesterNutrition = PREGNANCY_NUTRITION.filter(n => (n.trimester as readonly number[]).includes(pregnancy.trimester));

  const selectedStageIndex = overrideStageIndex !== null ? overrideStageIndex : closestStageIndex;
  const selectedStage = PREGNANCY_BABY_STAGES[selectedStageIndex];

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Baby className="w-4 h-4" /> },
    { id: 'baby-growth', label: 'Baby Growth', icon: <Heart className="w-4 h-4" /> },
    { id: 'medical', label: 'Medical Roadmap', icon: <Stethoscope className="w-4 h-4" /> },
    { id: 'nutrition', label: 'Nutrition', icon: <Apple className="w-4 h-4" /> },
    { id: 'education', label: 'Education', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'quiz', label: 'Knowledge Quiz', icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-pink-50/80 border border-pink-100 flex flex-col md:flex-row items-center gap-6 p-6 md:p-8 shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-r from-pink-100/50 to-transparent pointer-events-none" />
        
        <div className="w-32 h-32 md:w-48 md:h-48 relative flex-shrink-0 rounded-2xl overflow-hidden shadow-sm bg-white border border-pink-200/50 z-10">
          <Image 
            src="/images/platform/pregnancy_companion.png" 
            alt="Pregnancy Companion" 
            fill 
            className="object-cover"
          />
        </div>
        
        <div className="flex-1 text-center md:text-left z-10">
          <Badge className="mb-3 bg-[#EC4899] text-white border-0">
            Trimester {pregnancy.trimester}
          </Badge>
          <h2 className="text-3xl lg:text-4xl font-bold text-[#831843] flex items-center justify-center md:justify-start gap-2">
            Week {currentWeek}
          </h2>
          <p className="text-lg text-[#9D174D] mt-1">
            {profile ? formatProfileName(profile) : 'Mom'}&apos;s journey
          </p>
          <p className="text-sm text-[#BE185D] mt-3 font-medium">
            🎉 {daysRemaining} days to go! Due {format(new Date(pregnancy.dueDate), 'MMMM d, yyyy')}
          </p>

          {/* Progress */}
          <div className="mt-4 space-y-2 max-w-md mx-auto md:mx-0">
            <div className="flex justify-between text-xs font-semibold text-[#9D174D]">
              <span>Week {currentWeek} of {totalWeeks}</span>
              <span>{progressPercent}% complete</span>
            </div>
            <div className="h-3 bg-white/80 rounded-full overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full transition-all duration-1000 bg-gradient-to-r from-pink-400 to-pink-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Baby size */}
        <div className="flex flex-col items-center p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-pink-100 shadow-sm z-10 mt-4 md:mt-0">
          <p className="text-sm text-[#9D174D] font-medium">Baby is the size of a</p>
          <p className="text-5xl mt-2 text-center" style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}>🍌</p>
          <p className="text-lg font-bold text-[#831843] mt-3">{currentMilestone.babySize}</p>
          <p className="text-xs text-[#9D174D] mt-0.5">{currentMilestone.size}</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all whitespace-nowrap touch-target',
              activeTab === tab.id
                ? 'bg-[#EC4899] text-white shadow-md'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════ OVERVIEW TAB ════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Journey Infographic */}
          <Card className="card-healthcare overflow-hidden">
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                🗺️ Your Pregnancy Journey
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Image
                src="/images/pregnancy-journey.png"
                alt="Pregnancy Journey Week by Week - A visual guide showing baby development from poppy seed to watermelon size across 40 weeks"
                width={800}
                height={600}
                className="w-full h-auto rounded-b-xl"
                priority
              />
            </CardContent>
          </Card>

          {/* Hydration Gamification: The Lotus Pet */}
          <Card className="card-healthcare overflow-hidden border-2 border-blue-100 dark:border-blue-900/30">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center gap-8">
                {/* The Visual Pet */}
                <div className="w-32 h-32 rounded-full flex items-center justify-center relative shadow-inner bg-gradient-to-b from-blue-50 to-blue-100 dark:from-blue-950/40 dark:to-blue-900/20">
                  {waterCups <= 3 && (
                     <Sprout className="w-16 h-16 text-amber-600 dark:text-amber-500 animate-pulse transition-all" />
                  )}
                  {waterCups > 3 && waterCups <= 7 && (
                     <Leaf className="w-16 h-16 text-green-500 dark:text-green-400 transition-all" />
                  )}
                  {waterCups > 7 && waterCups < 10 && (
                     <Flower className="w-16 h-16 text-pink-300 dark:text-pink-400 transition-all" />
                  )}
                  {waterCups >= 10 && (
                     <div className="relative">
                       <Flower className="w-20 h-20 text-pink-500 dark:text-pink-400 drop-shadow-md animate-bounce transition-all" />
                       <Sparkles className="w-8 h-8 text-yellow-400 absolute -top-4 -right-4 animate-spin-slow" />
                     </div>
                  )}
                </div>

                {/* Tracking & Interaction */}
                <div className="flex-1 w-full space-y-4 text-center md:text-left">
                  <div>
                    <h3 className="text-lg font-bold text-foreground flex items-center justify-center md:justify-start gap-2">
                      <Droplets className="w-5 h-5 text-blue-500" />
                      Daily Hydration Lotus
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {waterCups < 10 
                        ? `Nurture your lotus! Drink ${10 - waterCups} more cups to reach full bloom.` 
                        : "You did it! Your lotus is fully bloomed and your baby is hydrated!"}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold text-blue-700 dark:text-blue-400">
                      <span>{waterCups} / {WATER_GOAL} Cups</span>
                      <span>{Math.min(100, Math.round((waterCups / WATER_GOAL) * 100))}%</span>
                    </div>
                    <div className="h-4 bg-blue-100 dark:bg-blue-950/50 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 transition-all duration-500 ease-out"
                        style={{ width: `${Math.min(100, (waterCups / WATER_GOAL) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <Button 
                    className="w-full bg-blue-500 hover:bg-blue-600 text-white shadow-md shadow-blue-500/20 gap-2"
                    onClick={() => setWaterCups(prev => prev + 1)}
                  >
                    <Plus className="w-4 h-4" /> Log a Cup (8oz)
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Baby Development */}
            <Card className="card-healthcare">
              <CardHeader>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#EC4899]" />
                  Baby Development This Week
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5">
                  {currentMilestone.developments.map((dev, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-[#EC4899]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] text-[#EC4899] font-bold">{i + 1}</span>
                      </div>
                      <p className="text-sm text-foreground">{dev}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Weekly Tip */}
            {weeklyEducation && (
              <Card className="card-healthcare border-l-4 border-l-[#EC4899]">
                <CardHeader>
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    💡 This Week&apos;s Tips
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">🩺 Symptom Guide</p>
                    <p className="text-sm text-foreground">{weeklyEducation.symptomTip}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30">
                    <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1">🥗 Nutrition Focus</p>
                    <p className="text-sm text-foreground">{weeklyEducation.nutritionFocus}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30">
                    <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1">⚠️ Warning Sign</p>
                    <p className="text-sm text-foreground">{weeklyEducation.warningSign}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Supplements */}
            <Card className="card-healthcare">
              <CardHeader>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  💊 Daily Supplements
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pregnancy.supplements.filter(s => s.active).map((sup) => (
                    <div key={sup.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div>
                        <p className="text-sm font-medium text-foreground">{sup.name}</p>
                        <p className="text-xs text-muted-foreground">{sup.dosage} · {sup.frequency}</p>
                      </div>
                      <Badge variant="secondary" className="text-[10px] bg-[#22C55E]/10 text-[#22C55E]">
                        Active
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Kick Counter */}
            <Card className="card-healthcare">
              <CardHeader>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Footprints className="w-4 h-4 text-[#F59E0B]" />
                  Kick Counter
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4">
                  <p className="text-4xl font-bold text-foreground">
                    {pregnancy.kickCounts.length > 0
                      ? pregnancy.kickCounts[pregnancy.kickCounts.length - 1].count
                      : 0}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">kicks today</p>
                  <Button className="mt-4 gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-white">
                    <Timer className="w-4 h-4" /> Start Counting
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ════════════════════════ BABY GROWTH TAB ════════════════════════ */}
      {activeTab === 'baby-growth' && (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            See how your baby grows week by week, and understand what you as a mother will experience at each stage.
          </p>

          <Card
            className={cn(
              'overflow-hidden transition-all border-2 border-[#EC4899] ring-2 ring-[#EC4899]/20 shadow-lg'
            )}
          >
            <CardContent className="p-0">
              {/* Stage Header */}
              <div className="flex items-center gap-3 p-4 lg:p-6 bg-gradient-to-br from-[#FDF2F8] to-[#FCE7F3]">
                <span className="text-4xl">{selectedStage.emoji}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-foreground">Week {selectedStage.week}</h3>
                    <Badge className="text-xs bg-[#EC4899] text-white">
                      Trimester {selectedStage.trimester}
                    </Badge>
                    {selectedStage.week === PREGNANCY_BABY_STAGES[closestStageIndex].week && (
                      <span className="text-xs text-[#EC4899] font-bold animate-pulse">← You are here</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Baby is the size of a <span className="font-semibold text-foreground">{selectedStage.babySize}</span> · {selectedStage.babyLength} · {selectedStage.babyWeight}
                  </p>
                </div>
              </div>

              {/* Baby Image */}
              <div className="px-4 lg:px-6">
                <div className="rounded-2xl overflow-hidden bg-gradient-to-b from-pink-50 to-purple-50 dark:from-pink-950/20 dark:to-purple-950/20">
                  <Image
                    src={selectedStage.image}
                    alt={`Baby at week ${selectedStage.week} - size of a ${selectedStage.babySize}`}
                    width={600}
                    height={400}
                    className="w-full h-auto max-h-[350px] object-contain"
                  />
                </div>
              </div>

              {/* Baby Description */}
              <div className="p-4 lg:p-6">
                <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/20 mb-4">
                  <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 flex items-center gap-2 mb-2">
                    <Baby className="w-4 h-4" /> Baby&apos;s Development
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed">{selectedStage.babyDescription}</p>
                </div>

                {/* Mother's Experience */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-[#EC4899] flex items-center gap-2">
                    <Heart className="w-4 h-4" /> What Mom Experiences
                  </h4>

                  {/* Physical */}
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/20">
                    <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase mb-1.5">🏋️ Physical Changes</p>
                    <p className="text-sm text-foreground leading-relaxed">{selectedStage.motherExperience.physical}</p>
                  </div>

                  {/* Emotional */}
                  <div className="p-3 rounded-xl bg-pink-50 dark:bg-pink-950/20">
                    <p className="text-[10px] font-bold text-pink-600 dark:text-pink-400 uppercase mb-1.5">💭 Emotional Journey</p>
                    <p className="text-sm text-foreground leading-relaxed">{selectedStage.motherExperience.emotional}</p>
                  </div>

                  {/* Common Symptoms */}
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20">
                    <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase mb-2">📋 Common Symptoms</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedStage.motherExperience.commonSymptoms.map((symptom, i) => (
                        <Badge key={i} variant="secondary" className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300">
                          {symptom}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Self Care */}
                  <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/20">
                    <p className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase mb-1.5">💚 Self-Care Tips</p>
                    <p className="text-sm text-foreground leading-relaxed">{selectedStage.motherExperience.selfCare}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOverrideStageIndex(Math.max(0, selectedStageIndex - 1))}
              disabled={selectedStageIndex === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <div className="flex gap-1">
              {PREGNANCY_BABY_STAGES.map((_, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    idx === selectedStageIndex ? "w-4 bg-[#EC4899]" : "w-1.5 bg-muted"
                  )}
                />
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOverrideStageIndex(Math.min(PREGNANCY_BABY_STAGES.length - 1, selectedStageIndex + 1))}
              disabled={selectedStageIndex === PREGNANCY_BABY_STAGES.length - 1}
            >
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* ════════════════════════ MEDICAL ROADMAP TAB ════════════════════════ */}
      {activeTab === 'medical' && (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            A complete roadmap of medical tests and scans recommended during pregnancy, following Indian healthcare standards.
          </p>

          {/* Current / Due Now */}
          {currentTests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#EC4899] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Due Now (Week {currentWeek})
              </h3>
              {currentTests.map((test, i) => (
                <Card key={i} className="border-2 border-[#EC4899]/30 bg-[#EC4899]/5">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{test.icon}</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-foreground">{test.name}</h4>
                          <Badge className={cn(
                            'text-[10px]',
                            test.urgency === 'critical' ? 'bg-red-500 text-white' :
                            test.urgency === 'optional' ? 'bg-gray-400 text-white' :
                            'bg-blue-500 text-white'
                          )}>
                            {test.urgency === 'critical' ? '⚡ Critical' : test.urgency === 'optional' ? 'Optional' : 'Routine'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{test.description}</p>
                        <p className="text-xs text-[#EC4899] mt-2 font-medium">📅 Week {test.weekRange[0]}–{test.weekRange[1]}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Completed */}
          {completedTests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#22C55E] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Completed ({completedTests.length})
              </h3>
              {completedTests.map((test, i) => (
                <Card key={i} className="card-healthcare opacity-80">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#22C55E] flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-foreground line-through">{test.name}</h4>
                        <p className="text-xs text-muted-foreground">Week {test.weekRange[0]}–{test.weekRange[1]}</p>
                      </div>
                      <span className="text-lg">{test.icon}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Upcoming */}
          {upcomingTests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                <Clock className="w-4 h-4" /> Upcoming ({upcomingTests.length})
              </h3>
              {upcomingTests.map((test, i) => (
                <Card key={i} className="card-healthcare">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Circle className="w-5 h-5 text-muted-foreground/40 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-medium text-foreground">{test.name}</h4>
                          <Badge variant="secondary" className={cn(
                            'text-[10px]',
                            test.urgency === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400' :
                            test.urgency === 'optional' ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' :
                            'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400'
                          )}>
                            {test.urgency === 'critical' ? '⚡ Critical' : test.urgency === 'optional' ? 'Optional' : 'Routine'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{test.description}</p>
                        <p className="text-xs text-muted-foreground mt-2">📅 Week {test.weekRange[0]}–{test.weekRange[1]}</p>
                      </div>
                      <span className="text-lg">{test.icon}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════ NUTRITION TAB ════════════════════════ */}
      {activeTab === 'nutrition' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">Pregnancy Nutrition Guide</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Essential nutrients for you and your baby, based on Indian diets.
              </p>
            </div>
            <Badge className="bg-[#22C55E] text-white">
              Trimester {pregnancy.trimester} Focus
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PREGNANCY_NUTRITION.map((item, i) => {
              const isCurrentTrimester = (item.trimester as readonly number[]).includes(pregnancy.trimester);
              
              // Map nutrient to an emoji
              let emoji = '🥗';
              if (item.nutrient.includes('Folic')) emoji = '🥬';
              if (item.nutrient.includes('Iron')) emoji = '🩸';
              if (item.nutrient.includes('Calcium')) emoji = '🥛';
              if (item.nutrient.includes('Protein')) emoji = '🥚';
              if (item.nutrient.includes('Omega')) emoji = '🐟';
              if (item.nutrient.includes('Fiber')) emoji = '🌾';

              return (
                <Card 
                  key={i} 
                  className={cn(
                    "transition-all duration-300",
                    isCurrentTrimester 
                      ? "border-[#22C55E]/50 ring-1 ring-[#22C55E]/20 bg-green-50/30 dark:bg-green-950/10 shadow-sm hover:shadow-md" 
                      : "opacity-80 hover:opacity-100"
                  )}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-xl",
                          isCurrentTrimester ? "bg-[#22C55E]/20" : "bg-muted"
                        )}>
                          {emoji}
                        </div>
                        <div>
                          <CardTitle className="text-base font-bold text-foreground">{item.nutrient}</CardTitle>
                          <div className="flex gap-1 mt-1">
                            {[1, 2, 3].map(t => {
                              const isActive = (item.trimester as readonly number[]).includes(t);
                              return (
                                <span 
                                  key={t} 
                                  className={cn(
                                    'w-5 h-5 rounded-full text-[9px] flex items-center justify-center font-bold',
                                    isActive 
                                      ? t === pregnancy.trimester 
                                        ? 'bg-[#22C55E] text-white ring-2 ring-white dark:ring-background' 
                                        : 'bg-[#22C55E]/20 text-[#22C55E]'
                                      : 'bg-muted text-muted-foreground/50'
                                  )}
                                  title={isActive ? `Important in Trimester ${t}` : `Less critical in Trimester ${t}`}
                                >
                                  T{t}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-2">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Why it matters</p>
                      <p className="text-sm font-medium text-foreground leading-snug">{item.importance}</p>
                    </div>
                    
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Indian Sources</p>
                      <div className="flex flex-wrap gap-1.5">
                        {item.foods.split(',').map((food, idx) => (
                          <Badge 
                            key={idx} 
                            variant="secondary" 
                            className={cn(
                              "text-xs font-normal border",
                              isCurrentTrimester 
                                ? "bg-white dark:bg-background border-[#22C55E]/30 text-foreground" 
                                : "bg-transparent border-border text-muted-foreground"
                            )}
                          >
                            {food.trim()}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ════════════════════════ EDUCATION TAB ════════════════════════ */}
      {activeTab === 'education' && (
        <div className="space-y-6">
          {/* Warning Signs */}
          <Card className="card-healthcare overflow-hidden border-l-4 border-l-red-500">
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-red-600 dark:text-red-400">
                <ShieldAlert className="w-4 h-4" />
                Emergency Warning Signs — Know When to Act
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                If you experience any of these symptoms, contact your doctor or go to the nearest hospital immediately. Do not wait.
              </p>
            </CardHeader>
            <CardContent className="p-0">

              <Image
                src="/images/pregnancy-warning-signs.png"
                alt="Pregnancy warning signs including severe headache, heavy bleeding, sudden swelling, reduced baby movement, blurred vision, and severe abdominal pain"
                width={800}
                height={600}
                className="w-full h-auto rounded-b-xl"
              />
            </CardContent>
          </Card>

          {/* Week-by-Week Education Cards */}
          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#8B5CF6]" />
                Week-by-Week Guide
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                What to expect, what to eat, and what to watch out for at every stage.
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {educationWeeks.map((week) => {
                  const edu = PREGNANCY_WEEKLY_EDUCATION[week];
                  const isCurrent = week === closestEducationWeek;
                  const isPast = week < currentWeek - 2;

                  return (
                    <div
                      key={week}
                      className={cn(
                        'p-4 rounded-xl border transition-all',
                        isCurrent
                          ? 'border-[#EC4899] bg-[#EC4899]/5 ring-1 ring-[#EC4899]/20'
                          : isPast
                          ? 'border-border opacity-60'
                          : 'border-border'
                      )}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <Badge className={cn(
                          'text-xs',
                          isCurrent ? 'bg-[#EC4899] text-white' : 'bg-muted text-muted-foreground'
                        )}>
                          Week {week}
                        </Badge>
                        {isCurrent && (
                          <span className="text-xs text-[#EC4899] font-medium animate-pulse">← You are here</span>
                        )}
                      </div>

                      <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* 1. Baby Growth Image */}
                        <div className="rounded-xl overflow-hidden bg-pink-50 dark:bg-pink-950/20 shadow-sm border border-pink-100 dark:border-pink-900/50 flex flex-col items-center">
                          <div className="p-2 w-full text-center text-[10px] font-bold text-pink-600 uppercase tracking-wider bg-white/50 dark:bg-black/20">Baby Growth</div>
                          <Image
                            src={`/images/baby-week-${week}.png`}
                            alt={`Pregnancy Week ${week} Development`}
                            width={300}
                            height={200}
                            className="w-full h-auto max-h-[160px] object-contain py-2"
                          />
                        </div>
                        
                        {/* 2. Mother's Journey Image */}
                        <div className="rounded-xl overflow-hidden bg-orange-50 dark:bg-orange-950/20 shadow-sm border border-orange-100 dark:border-orange-900/50 flex flex-col items-center">
                          <div className="p-2 w-full text-center text-[10px] font-bold text-orange-600 uppercase tracking-wider bg-white/50 dark:bg-black/20">Mother's Journey</div>
                          <Image
                            src={week <= 12 ? `/images/mother-week-${week}.png` : `/images/baby-week-${week}.png`}
                            alt={`Mother at Week ${week}`}
                            width={300}
                            height={200}
                            className={cn("w-full h-auto max-h-[160px] object-contain py-2", week > 12 && "opacity-50 grayscale")}
                          />
                        </div>

                        {/* 3. Nutrition Focus Image */}
                        <div className="rounded-xl overflow-hidden bg-green-50 dark:bg-green-950/20 shadow-sm border border-green-100 dark:border-green-900/50 flex flex-col items-center">
                          <div className="p-2 w-full text-center text-[10px] font-bold text-green-600 uppercase tracking-wider bg-white/50 dark:bg-black/20">Nutrition Focus</div>
                          <Image
                            src={week <= 12 ? `/images/nutrition-week-${week}.png` : `/images/baby-week-${week}.png`}
                            alt={`Nutrition at Week ${week}`}
                            width={300}
                            height={200}
                            className={cn("w-full h-auto max-h-[160px] object-contain py-2", week > 12 && "opacity-50 grayscale")}
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                          <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase mb-1">Symptoms</p>
                          <p className="text-xs text-foreground">{edu.symptomTip}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-green-50 dark:bg-green-950/30">
                          <p className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase mb-1">Nutrition</p>
                          <p className="text-xs text-foreground">{edu.nutritionFocus}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30">
                          <p className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase mb-1">⚠️ Watch For</p>
                          <p className="text-xs text-foreground">{edu.warningSign}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Weight Tracking */}
          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#8B5CF6]" />
                Weight Tracking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pregnancy.weightLog.slice(-4).reverse().map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{format(new Date(entry.date), 'MMM d')}</span>
                    <span className="text-sm font-semibold text-foreground">{entry.weight} {entry.unit}</span>
                  </div>
                ))}
              </div>
              {pregnancy.weightLog.length >= 2 && (
                <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#8B5CF6]" />
                  <span className="text-xs text-muted-foreground">
                    Gained {(pregnancy.weightLog[pregnancy.weightLog.length - 1].weight - pregnancy.weightLog[0].weight).toFixed(1)} {pregnancy.weightLog[0].unit} total
                  </span>
                </div>
              )}
              <Button variant="outline" size="sm" className="w-full mt-3 gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Log Weight
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ════════════════════════ QUIZ TAB ════════════════════════ */}
      {activeTab === 'quiz' && (
        <div className="space-y-6 max-w-2xl mx-auto">
          <Card className="card-healthcare overflow-hidden border-0 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto bg-amber-100 dark:bg-amber-900/40 p-3 rounded-full w-14 h-14 flex items-center justify-center mb-2">
                <CheckCircle2 className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              </div>
              <CardTitle className="text-xl font-bold text-amber-800 dark:text-amber-300">Pregnancy Knowledge Quiz</CardTitle>
              <p className="text-sm text-amber-700/70 dark:text-amber-400/70">Test your knowledge and earn points for your Family Health Score!</p>
            </CardHeader>
            <CardContent>
              {currentQuizIndex < PREGNANCY_QUIZ.length ? (
                <div className="space-y-6">
                  <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground">
                    <span>Question {currentQuizIndex + 1} of {PREGNANCY_QUIZ.length}</span>
                    <span>Score: {quizScore}</span>
                  </div>
                  
                  <div className="p-4 bg-white dark:bg-card rounded-xl shadow-sm border border-border">
                    <h3 className="text-lg font-medium text-foreground mb-4">{PREGNANCY_QUIZ[currentQuizIndex].question}</h3>
                    
                    <div className="space-y-2">
                      {PREGNANCY_QUIZ[currentQuizIndex].options.map((option, idx) => (
                        <button
                          key={idx}
                          onClick={() => !showQuizResult && setSelectedAnswer(idx)}
                          disabled={showQuizResult}
                          className={cn(
                            "w-full text-left p-3 rounded-lg border transition-all text-sm font-medium",
                            !showQuizResult && selectedAnswer === idx ? "border-amber-500 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 ring-2 ring-amber-500/20" : "border-border hover:bg-muted/50",
                            showQuizResult && idx === PREGNANCY_QUIZ[currentQuizIndex].answer ? "border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" : "",
                            showQuizResult && selectedAnswer === idx && selectedAnswer !== PREGNANCY_QUIZ[currentQuizIndex].answer ? "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400" : ""
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span>{option}</span>
                            {showQuizResult && idx === PREGNANCY_QUIZ[currentQuizIndex].answer && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                            {showQuizResult && selectedAnswer === idx && selectedAnswer !== PREGNANCY_QUIZ[currentQuizIndex].answer && <XCircle className="w-4 h-4 text-red-600" />}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {showQuizResult && (
                    <div className={cn(
                      "p-4 rounded-xl border",
                      selectedAnswer === PREGNANCY_QUIZ[currentQuizIndex].answer 
                        ? "bg-green-50/50 border-green-200 dark:bg-green-950/20 dark:border-green-900/50" 
                        : "bg-red-50/50 border-red-200 dark:bg-red-950/20 dark:border-red-900/50"
                    )}>
                      <p className={cn(
                        "text-sm font-bold mb-1",
                        selectedAnswer === PREGNANCY_QUIZ[currentQuizIndex].answer ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"
                      )}>
                        {selectedAnswer === PREGNANCY_QUIZ[currentQuizIndex].answer ? '🎉 Correct!' : '💡 Actually...'}
                      </p>
                      <p className="text-sm text-foreground/80 leading-relaxed">
                        {PREGNANCY_QUIZ[currentQuizIndex].explanation}
                      </p>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    {!showQuizResult ? (
                      <Button 
                        className="bg-amber-500 hover:bg-amber-600 text-white" 
                        disabled={selectedAnswer === null}
                        onClick={() => {
                          if (selectedAnswer === PREGNANCY_QUIZ[currentQuizIndex].answer) {
                            setQuizScore(s => s + 1);
                          }
                          setShowQuizResult(true);
                        }}
                      >
                        Submit Answer
                      </Button>
                    ) : (
                      <Button 
                        className="bg-amber-500 hover:bg-amber-600 text-white"
                        onClick={() => {
                          setShowQuizResult(false);
                          setSelectedAnswer(null);
                          setCurrentQuizIndex(i => i + 1);
                        }}
                      >
                        {currentQuizIndex === PREGNANCY_QUIZ.length - 1 ? 'Finish Quiz' : 'Next Question'} <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">🏆</div>
                  <h3 className="text-2xl font-bold text-amber-800 dark:text-amber-300 mb-2">Quiz Completed!</h3>
                  <p className="text-lg text-foreground mb-6">You scored {quizScore} out of {PREGNANCY_QUIZ.length}</p>
                  <Button 
                    variant="outline" 
                    className="border-amber-200 text-amber-700 hover:bg-amber-50"
                    onClick={() => {
                      setCurrentQuizIndex(0);
                      setQuizScore(0);
                      setShowQuizResult(false);
                      setSelectedAnswer(null);
                    }}
                  >
                    Retake Quiz
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
