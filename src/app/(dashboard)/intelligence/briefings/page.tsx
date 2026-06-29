'use client';

import React, { useState, useEffect } from 'react';
import { generateMonthlyBriefing } from '@/app/actions/ai-briefing';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, FileText, CalendarDays } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';

export default function HealthBriefingsPage() {
  const [briefing, setBriefing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  const handleGenerate = async () => {
    setLoading(true);
    setBriefing(null);
    try {
      const res = await generateMonthlyBriefing(currentMonth, currentYear);
      if (res.success && res.report) {
        setBriefing(res.report);
        toast.success('Briefing generated successfully');
      } else {
        toast.error(res.error || 'Failed to generate briefing');
      }
    } catch (err: any) {
      toast.error('An unexpected error occurred');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="w-8 h-8 text-primary" />
            AI Health Briefing
          </h1>
          <p className="text-muted-foreground mt-1">
            Generate an executive summary of your family's health trends for {new Date(currentYear, currentMonth - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}.
          </p>
        </div>
        <Button onClick={handleGenerate} disabled={loading} className="gap-2 bg-gradient-to-r from-primary to-primary/80">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          {loading ? 'Analyzing Data...' : 'Generate Briefing'}
        </Button>
      </div>

      {!briefing && !loading && (
        <Card className="border-dashed border-2 bg-muted/20">
          <CardContent className="py-20 text-center flex flex-col items-center justify-center">
            <CalendarDays className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-medium text-foreground">No Briefing Generated Yet</h3>
            <p className="text-muted-foreground max-w-md mt-2">
              Our AI will analyze your family's steps, sleep, active medications, and recent appointments to provide a comprehensive summary.
            </p>
            <Button onClick={handleGenerate} variant="outline" className="mt-6">
              Generate Now
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card className="border-primary/20 shadow-lg animate-pulse">
          <CardContent className="py-24 text-center flex flex-col items-center justify-center space-y-4">
            <Sparkles className="w-12 h-12 text-primary animate-spin-slow" />
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-foreground">Analyzing Health Telemetry...</h3>
              <p className="text-sm text-muted-foreground">Synthesizing steps, appointments, and active medications.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {briefing && !loading && (
        <Card className="shadow-lg border-primary/10 overflow-hidden">
          <CardHeader className="bg-primary/5 border-b pb-6">
            <CardTitle className="text-2xl flex items-center gap-2">
              <FileText className="text-primary w-6 h-6" />
              Executive Health Summary
            </CardTitle>
            <CardDescription>
              AI-generated analysis for {new Date(currentYear, currentMonth - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 prose prose-slate dark:prose-invert max-w-none prose-headings:text-primary prose-a:text-primary hover:prose-a:text-primary/80">
            <ReactMarkdown>{briefing}</ReactMarkdown>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
