'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface Question {
  id: string;
  category: string;
  medication_name: string;
  question_text: string;
  options: string[];
  correct_answer_index: number;
  explanation: string;
  difficulty: string;
}

interface QuizCardProps {
  question: Question;
  onAnswer: (isCorrect: boolean, difficulty: string) => Promise<void>;
  onNext: () => void;
  isLast: boolean;
}

export function QuizCard({ question, onAnswer, onNext, isLast }: QuizCardProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasAnswered, setHasAnswered] = useState(false);

  const handleSelect = async (idx: number) => {
    if (hasAnswered || isSubmitting) return;
    
    setSelectedIdx(idx);
    setIsSubmitting(true);
    const isCorrect = idx === question.correct_answer_index;
    
    await onAnswer(isCorrect, question.difficulty);
    
    setHasAnswered(true);
    setIsSubmitting(false);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto overflow-hidden border-border/50 shadow-lg">
      <div className="h-2 bg-gradient-to-r from-blue-500 to-indigo-500" />
      <CardHeader className="pb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-semibold text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-1 rounded-full uppercase tracking-wider">
            {question.category}
          </span>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <BrainCircuit className="w-3.5 h-3.5" />
            {question.difficulty.charAt(0).toUpperCase() + question.difficulty.slice(1)}
          </span>
        </div>
        <CardTitle className="text-xl md:text-2xl font-bold leading-tight">
          {question.question_text}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3">
          {question.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isCorrect = idx === question.correct_answer_index;
            
            let btnClass = "w-full justify-start h-auto p-4 text-left whitespace-normal text-sm md:text-base border-2 ";
            
            if (!hasAnswered) {
              btnClass += isSelected ? "border-primary bg-primary/5" : "border-border hover:border-primary/30 hover:bg-muted";
            } else {
              if (isCorrect) {
                btnClass += "border-green-500 bg-green-500/10 text-green-700 dark:text-green-400";
              } else if (isSelected && !isCorrect) {
                btnClass += "border-red-500 bg-red-500/10 text-red-700 dark:text-red-400";
              } else {
                btnClass += "border-border opacity-50";
              }
            }

            return (
              <Button
                key={idx}
                variant="outline"
                className={btnClass}
                onClick={() => handleSelect(idx)}
                disabled={hasAnswered || isSubmitting}
              >
                <div className="flex items-center w-full">
                  <span className="w-6 h-6 rounded-full border border-current flex items-center justify-center mr-3 flex-shrink-0 text-xs">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {hasAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 ml-2 text-green-500 flex-shrink-0" />}
                  {hasAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 ml-2 text-red-500 flex-shrink-0" />}
                </div>
              </Button>
            );
          })}
        </div>

        <AnimatePresence>
          {hasAnswered && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              className="rounded-xl bg-muted/50 p-4 border border-border"
            >
              <h4 className="font-semibold text-sm mb-1 flex items-center gap-2">
                {selectedIdx === question.correct_answer_index ? (
                  <span className="text-green-600 dark:text-green-400 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Correct!</span>
                ) : (
                  <span className="text-red-600 dark:text-red-400 flex items-center gap-1"><XCircle className="w-4 h-4" /> Incorrect</span>
                )}
              </h4>
              <p className="text-sm text-muted-foreground">{question.explanation}</p>
              
              <div className="mt-4 flex justify-end">
                <Button onClick={onNext} className="gap-2">
                  {isLast ? "Finish Quiz" : "Next Question"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
