'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, GraduationCap, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LevelProgress } from '@/components/pharmacy/LevelProgress';
import { QuizCard, Question } from '@/components/pharmacy/QuizCard';
import { getPharmacistStats, submitQuizAnswer, getRandomQuizQuestions } from '@/app/actions/pharmacyGamification';
import { Card, CardContent } from '@/components/ui/card';

export default function PharmacyAcademyPage() {
  const [stats, setStats] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [sessionPoints, setSessionPoints] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const s = await getPharmacistStats();
      setStats(s);
      const q = await getRandomQuizQuestions(3); // Start with 3 from DB
      setQuestions(q);
    } catch (err) {
      console.error(err);
    }
    setIsLoading(false);
  };

  const handleGenerateMore = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/quiz/generate', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to generate');
      const data = await res.json();
      setQuestions(data.questions);
      setCurrentIdx(0);
      setQuizCompleted(false);
      setSessionPoints(0);
    } catch (err) {
      console.error(err);
      alert('Failed to generate new questions. Try again later.');
    }
    setIsGenerating(false);
  };

  const handleAnswer = async (isCorrect: boolean, difficulty: string) => {
    try {
      const result = await submitQuizAnswer(isCorrect, questions[currentIdx].category, difficulty);
      setSessionPoints(prev => prev + result.pointsAwarded);
      // Update local stats optimistically
      setStats((prev: any) => ({
        ...prev,
        total_points: result.newTotalPoints,
        current_level: result.newLevel,
        current_streak: result.newStreak,
      }));
    } catch (err) {
      console.error("Failed to submit answer:", err);
    }
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
    } else {
      setQuizCompleted(true);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 animate-fade-in max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
          <GraduationCap className="w-8 h-8 text-blue-500" />
          Pharmacy Academy
        </h1>
        <p className="text-muted-foreground mt-2">
          Sharpen your medical knowledge, earn points, and level up your expertise.
        </p>
      </div>

      {stats && <LevelProgress stats={stats} />}

      {/* Quiz Area */}
      <div className="pt-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            Daily Challenge
          </h2>
          {questions.length > 0 && !quizCompleted && (
            <span className="text-sm font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">
              Question {currentIdx + 1} of {questions.length}
            </span>
          )}
        </div>

        {questions.length === 0 ? (
          <Card className="border-dashed border-2 bg-transparent shadow-none">
            <CardContent className="py-12 text-center">
              <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Questions Available</h3>
              <p className="text-muted-foreground max-w-md mx-auto mb-6">
                It looks like there are no questions in the database yet. Generate some using AI!
              </p>
              <Button onClick={handleGenerateMore} disabled={isGenerating} className="gap-2">
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Generate with AI
              </Button>
            </CardContent>
          </Card>
        ) : quizCompleted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Card className="border-border/50 shadow-lg bg-gradient-to-br from-green-500/10 to-emerald-500/5">
              <CardContent className="py-12 text-center">
                <div className="w-20 h-20 bg-green-500/20 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <GraduationCap className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">Challenge Completed!</h3>
                <p className="text-muted-foreground mb-6">
                  You earned <strong className="text-green-600 dark:text-green-400">+{sessionPoints} XP</strong> in this session.
                </p>
                <div className="flex justify-center gap-4">
                  <Button variant="outline" onClick={loadData}>Back to Dashboard</Button>
                  <Button onClick={handleGenerateMore} disabled={isGenerating} className="gap-2">
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Train More
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <QuizCard
                question={questions[currentIdx]}
                onAnswer={handleAnswer}
                onNext={handleNext}
                isLast={currentIdx === questions.length - 1}
              />
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
