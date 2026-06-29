'use client';

import React, { useState, useEffect } from 'react';
import { useHealthIntelligenceStore, useProfileStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, TrendingDown, Activity, ActivitySquare, AlertCircle, CheckCircle2, Plus, X, ScanText, Loader2, Database, Upload, FileHeart, Stethoscope, Sparkles } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceArea } from 'recharts';
import { cn } from '@/lib/utils';
import type { HealthMetric } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import Link from 'next/link';
import { formatProfileName } from '@/lib/utils';

export default function IntelligencePage() {
  const { profiles } = useProfileStore();
  const { metrics, radiologyReports, getFamilyHealthScore, addMetric, addRadiologyReport, initialize } = useHealthIntelligenceStore();
  const [mounted, setMounted] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isScanningRad, setIsScanningRad] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const radInputRef = React.useRef<HTMLInputElement>(null);
  const [newMetric, setNewMetric] = useState<Partial<HealthMetric>>({
    type: 'weight',
    value: 0,
    unit: 'kg',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    setMounted(true);
    if (profiles.length > 0 && !newMetric.profileId) {
      setNewMetric(prev => ({ ...prev, profileId: profiles[0].id }));
    }
  }, [profiles]);

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMetric.profileId || !newMetric.type || !newMetric.value) return;

    addMetric({
      id: `metric-${Date.now()}`,
      profileId: newMetric.profileId,
      type: newMetric.type as any,
      value: Number(newMetric.value),
      unit: newMetric.unit || '',
      date: newMetric.date || new Date().toISOString(),
      trend: 'stable',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setShowLogModal(false);
  };

  const generateDemoData = async () => {
    if (profiles.length === 0) {
      toast.error('Please create a family member profile first before seeding data.');
      return;
    }
    setIsGenerating(true);
    
    // Pick the first profile as the "Patient"
    const patient = profiles[0];
    const supabase = createClient();
    
    // Create chronological dummy data (past 6 months)
    const mockData = [];
    const now = new Date();
    
    // TSH progression (improving from Hypothyroidism)
    const tshValues = [6.8, 5.5, 4.8, 4.2, 3.5, 2.9];
    
    // HbA1c progression (improving from Pre-diabetes)
    const hba1cValues = [6.5, 6.4, 6.2, 6.0, 5.8, 5.6];

    for (let i = 0; i < 6; i++) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - (5 - i));
      
      mockData.push({
        profile_id: patient.id,
        type: 'thyroid_tsh',
        value: tshValues[i],
        unit: 'mIU/L',
        date: d.toISOString(),
        trend: i > 0 && tshValues[i] < tshValues[i-1] ? 'improving' : 'stable',
        interpretation: i === 5 ? 'Your TSH is now in the optimal green zone.' : undefined
      });
      
      mockData.push({
        profile_id: patient.id,
        type: 'hba1c',
        value: hba1cValues[i],
        unit: '%',
        date: d.toISOString(),
        trend: i > 0 && hba1cValues[i] < hba1cValues[i-1] ? 'improving' : 'stable',
        interpretation: i === 5 ? 'Great job! Your HbA1c is returning to normal.' : undefined
      });
    }

    await supabase.from('health_metrics').insert(mockData);
    
    useHealthIntelligenceStore.setState({ initialized: false });
    await initialize();
    setIsGenerating(false);
  };

  const handleScanLabReport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Default to the first profile (since lab report might not specify clearly yet)
    // Or we could ask the user, but for demo we just pick the first profile.
    const profileId = profiles[0]?.id;
    if (!profileId) {
      toast.error('Please create a family member profile first before scanning reports.');
      return;
    }

    setIsScanning(true);
    toast.info('Scanning Lab Report...', { id: 'scan-toast' });

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result?.toString() || '';

        const res = await fetch('/api/analyze-lab-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64Data,
            mimeType: file.type,
          }),
        });

        if (!res.ok) throw new Error('Analysis failed');

        const data = await res.json();
        
        if (data.metrics && data.metrics.length > 0) {
          const supabase = createClient();
          const newMetrics = data.metrics.map((m: any) => ({
            profile_id: profileId,
            type: m.type,
            value: m.value,
            unit: m.unit,
            date: data.reportDate || new Date().toISOString(),
            trend: 'stable'
          }));

          await supabase.from('health_metrics').insert(newMetrics);
          useHealthIntelligenceStore.setState({ initialized: false });
          await initialize();
          
          toast.success(`Extracted ${data.metrics.length} metrics from the report!`, { id: 'scan-toast' });
        } else {
          toast.error('No clear metrics found in the document.', { id: 'scan-toast' });
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toast.error(err.message || 'Failed to parse lab report.', { id: 'scan-toast' });
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleScanRadiologyReport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const profileId = profiles[0]?.id;
    if (!profileId) {
      toast.error('Please create a family member profile first before scanning reports.');
      return;
    }

    setIsScanningRad(true);
    toast.info('Scanning Radiology Report...', { id: 'scan-rad-toast' });

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result?.toString() || '';

        const res = await fetch('/api/analyze-radiology', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64Data,
            mimeType: file.type,
          }),
        });

        if (!res.ok) throw new Error('Analysis failed');

        const data = await res.json();
        
        await addRadiologyReport({
          id: `rad-${Date.now()}`,
          profileId,
          reportType: data.reportType,
          clinicalIndication: data.clinicalIndication,
          findings: data.findings,
          impression: data.impression,
          severity: data.severity,
          date: data.reportDate || new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        
        toast.success(`Successfully analyzed ${data.reportType}!`, { id: 'scan-rad-toast' });
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toast.error(err.message || 'Failed to parse radiology report.', { id: 'scan-rad-toast' });
    } finally {
      setIsScanningRad(false);
      if (radInputRef.current) radInputRef.current.value = '';
    }
  };

  if (!mounted) return null;

  // Group metrics by profile and then by type
  const groupedMetrics = metrics.reduce((acc, metric) => {
    if (!acc[metric.profileId]) acc[metric.profileId] = {};
    if (!acc[metric.profileId][metric.type]) acc[metric.profileId][metric.type] = [];
    acc[metric.profileId][metric.type].push(metric);
    return acc;
  }, {} as Record<string, Record<string, HealthMetric[]>>);

  const formatType = (type: string) => {
    const names: Record<string, string> = {
      'hba1c': '3-Month Blood Sugar Average (HbA1c)',
      'fasting_sugar': 'Fasting Blood Sugar',
      'bp_systolic': 'Blood Pressure (Systolic)',
      'bp_diastolic': 'Blood Pressure (Diastolic)',
      'weight': 'Body Weight',
      'bmi': 'Body Mass Index (BMI)',
      'cholesterol': 'Total Cholesterol',
      'thyroid_tsh': 'Overall Thyroid Health (TSH)',
      'thyroid_t3': 'Active Thyroid Hormone (T3)',
      'thyroid_t4': 'Storage Thyroid Hormone (T4)'
    };
    if (names[type]) return names[type];
    
    // Auto-format AI generated snake_case keys (e.g. ldl_cholesterol -> LDL Cholesterol)
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const getReferenceZones = (type: string) => {
    switch (type) {
      case 'hba1c':
        return [
          { y1: 0, y2: 5.7, fill: '#22c55e', opacity: 0.1 }, // Green (Normal)
          { y1: 5.7, y2: 6.4, fill: '#eab308', opacity: 0.1 }, // Yellow (Pre-diabetic)
          { y1: 6.4, y2: 15, fill: '#ef4444', opacity: 0.1 }, // Red (Diabetic)
        ];
      case 'fasting_sugar':
        return [
          { y1: 0, y2: 100, fill: '#22c55e', opacity: 0.1 }, // Green
          { y1: 100, y2: 125, fill: '#eab308', opacity: 0.1 }, // Yellow
          { y1: 125, y2: 300, fill: '#ef4444', opacity: 0.1 }, // Red
        ];
      case 'thyroid_tsh':
        return [
          { y1: 0, y2: 0.4, fill: '#ef4444', opacity: 0.1 }, // Red (Hyper)
          { y1: 0.4, y2: 4.0, fill: '#22c55e', opacity: 0.1 }, // Green (Normal)
          { y1: 4.0, y2: 5.0, fill: '#eab308', opacity: 0.1 }, // Yellow
          { y1: 5.0, y2: 20, fill: '#ef4444', opacity: 0.1 }, // Red (Hypo)
        ];
      case 'bp_systolic':
        return [
          { y1: 0, y2: 120, fill: '#22c55e', opacity: 0.1 },
          { y1: 120, y2: 130, fill: '#eab308', opacity: 0.1 },
          { y1: 130, y2: 200, fill: '#ef4444', opacity: 0.1 },
        ];
      default:
        return [];
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingDown className="w-5 h-5 text-green-500" />; // For things like HbA1c/Weight down is usually good, but we'll use generic
      case 'deteriorating': return <TrendingUp className="w-5 h-5 text-red-500" />;
      case 'stable': return <Activity className="w-5 h-5 text-blue-500" />;
      default: return null;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return 'text-green-600 bg-green-500/10 border-green-200 dark:border-green-900';
      case 'deteriorating': return 'text-red-600 bg-red-500/10 border-red-200 dark:border-red-900';
      case 'stable': return 'text-blue-600 bg-blue-500/10 border-blue-200 dark:border-blue-900';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Health Intelligence Hub</h1>
          <p className="text-muted-foreground">Plain English insights and longitudinal tracking of your family's vital health markers.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/intelligence/briefings">
            <Button variant="default" className="gap-2 bg-gradient-to-r from-primary to-primary/80 shrink-0">
              <Sparkles className="w-4 h-4" />
              Monthly Briefing
            </Button>
          </Link>
          <Button onClick={generateDemoData} disabled={isGenerating} variant="outline" className="gap-2 shrink-0 border-blue-500/20 text-blue-600 hover:bg-blue-500/5">
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Seed Demo Data
          </Button>
          <input 
            type="file" 
            accept="image/*,application/pdf" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleScanLabReport} 
          />
          <Button 
            variant="outline" 
            className="gap-2 shrink-0 border-primary/20 text-primary hover:bg-primary/5"
            disabled={isScanning}
            onClick={() => fileInputRef.current?.click()}
          >
            {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
            {isScanning ? "Scanning..." : "Scan Lab Report"}
          </Button>
          <input 
            type="file" 
            accept="image/*,application/pdf" 
            className="hidden" 
            ref={radInputRef} 
            onChange={handleScanRadiologyReport} 
          />
          <Button 
            variant="outline" 
            className="gap-2 shrink-0 border-purple-500/20 text-purple-600 hover:bg-purple-500/5"
            disabled={isScanningRad}
            onClick={() => radInputRef.current?.click()}
          >
            {isScanningRad ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileHeart className="w-4 h-4" />}
            {isScanningRad ? "Analyzing..." : "Scan Radiology"}
          </Button>
          <Button onClick={() => setShowLogModal(true)} className="gap-2 shrink-0 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary">
            <Plus className="w-4 h-4" /> Log Manual Metric
          </Button>
        </div>
      </div>

      {profiles.length === 0 ? (
        <Card className="card-healthcare">
          <CardContent className="py-16 text-center">
            <ActivitySquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Family Members Found</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              To start tracking health trends, analyzing lab reports, and logging metrics, you need to add a family member to your profile first.
            </p>
            <Link href="/family">
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Add Family Member
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : Object.keys(groupedMetrics).length === 0 ? (
        <Card className="card-healthcare">
          <CardContent className="py-16 text-center">
            <ActivitySquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Health Data Yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              Seed demo data or scan a lab report to see beautiful health trend graphs for your family.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {Object.entries(groupedMetrics).map(([profileId, profileMetrics]) => {
            const profile = profiles.find(p => p.id === profileId);
            if (!profile) return null;
          
          const score = getFamilyHealthScore(profile.id);

          return (
            <Card key={profileId} className="overflow-hidden border-border bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="bg-muted/50 border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{formatProfileName(profile)}</CardTitle>
                    <CardDescription>Health Score</CardDescription>
                  </div>
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg border-4",
                    score >= 80 ? "border-green-500 text-green-600" : score >= 60 ? "border-amber-500 text-amber-600" : "border-red-500 text-red-600"
                  )}>
                    {score}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {Object.entries(profileMetrics as Record<string, HealthMetric[]>).map(([type, typeMetrics]) => {
                    // Sort chronologically
                    const sorted = [...typeMetrics].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                    const latest = sorted[sorted.length - 1];
                    const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;

                    return (
                      <div key={type} className="p-4 sm:p-5 hover:bg-muted/20 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                          <div>
                            <h4 className="font-semibold text-foreground flex items-center gap-2">
                              <ActivitySquare className="w-4 h-4 text-primary flex-shrink-0" />
                              {formatType(type)}
                            </h4>
                            {latest.interpretation && (
                              <p className={cn(
                                "text-sm mt-1 flex items-start sm:items-center gap-1.5",
                                latest.trend === 'deteriorating' ? "text-red-600 dark:text-red-400 font-medium" : "text-muted-foreground"
                              )}>
                                {latest.trend === 'deteriorating' && <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 sm:mt-0" />}
                                {latest.trend === 'improving' && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5 sm:mt-0" />}
                                <span>{latest.interpretation}</span>
                              </p>
                            )}
                          </div>
                          <Badge variant="outline" className={cn("capitalize flex items-center gap-1 self-start sm:self-auto", getTrendColor(latest.trend))}>
                            {getTrendIcon(latest.trend)}
                            {latest.trend}
                          </Badge>
                        </div>

                        {/* Real Recharts LineChart */}
                        <div className="h-48 mt-6 w-full -ml-4 pr-4">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart 
                              data={sorted.map(m => ({ 
                                date: new Date(m.date).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }), 
                                value: m.value 
                              }))} 
                              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                            >
                              <XAxis 
                                dataKey="date" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 10, fill: '#888888' }} 
                                dy={10} 
                              />
                              <YAxis 
                                domain={['auto', 'auto']} 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fontSize: 10, fill: '#888888' }} 
                                width={40}
                              />
                              {getReferenceZones(type).map((zone, idx) => (
                                <ReferenceArea key={idx} y1={zone.y1} y2={zone.y2} fill={zone.fill} fillOpacity={zone.opacity} />
                              ))}
                              <Tooltip 
                                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                itemStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                                formatter={(value: any) => [`${value}`, formatType(type)]}
                                labelStyle={{ color: '#64748b', fontSize: '12px' }}
                              />
                              <Line 
                                type="monotone" 
                                dataKey="value" 
                                stroke={latest.trend === 'deteriorating' ? '#ef4444' : latest.trend === 'improving' ? '#22c55e' : '#3b82f6'} 
                                strokeWidth={3}
                                dot={{ fill: latest.trend === 'deteriorating' ? '#ef4444' : latest.trend === 'improving' ? '#22c55e' : '#3b82f6', strokeWidth: 2, r: 4 }}
                                activeDot={{ r: 6 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
        </div>
      )}

      {/* Radiology Section */}
      {radiologyReports && radiologyReports.length > 0 && (
        <div className="space-y-4 mt-8 pt-8 border-t border-border">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-purple-500" />
            <h2 className="text-xl font-bold">Radiology Insights</h2>
          </div>
          <p className="text-muted-foreground text-sm">AI-translated radiology reports in plain English.</p>
          
          <div className="grid gap-4 md:grid-cols-2">
            {radiologyReports.map((report) => {
              const profile = profiles.find(p => p.id === report.profileId);
              let severityColor = "bg-green-500/10 text-green-600 border-green-200 dark:border-green-900";
              if (report.severity === 'attention_needed') severityColor = "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900";
              if (report.severity === 'urgent') severityColor = "bg-red-500/10 text-red-600 border-red-200 dark:border-red-900";

              return (
                <Card key={report.id} className="card-healthcare">
                  <CardHeader className="pb-3 border-b border-border/50">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          {report.reportType}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {profile ? formatProfileName(profile) : 'Unknown'} • {new Date(report.date).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <Badge variant="outline" className={cn("uppercase text-[10px] tracking-wider", severityColor)}>
                        {report.severity.replace('_', ' ')}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    {report.clinicalIndication && (
                      <div>
                        <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Reason for Scan</h5>
                        <p className="text-sm text-foreground">{report.clinicalIndication}</p>
                      </div>
                    )}
                    <div>
                      <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Key Findings</h5>
                      <p className="text-sm text-foreground leading-relaxed">{report.findings}</p>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg border border-border">
                      <h5 className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Doctor's Impression</h5>
                      <p className="text-sm font-medium text-foreground leading-relaxed">{report.impression}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-md shadow-2xl animate-in zoom-in-95">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
              <CardTitle className="text-lg">Log Health Metric</CardTitle>
              <button onClick={() => setShowLogModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </CardHeader>
            <CardContent className="pt-6">
              {profiles.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-muted-foreground mb-4">Please add a family member first.</p>
                  <Link href="/family">
                    <Button className="w-full">Go to Family Settings</Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleLogSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Family Member</label>
                    <select 
                      className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={newMetric.profileId}
                      onChange={(e) => setNewMetric({ ...newMetric, profileId: e.target.value })}
                    >
                      {profiles.map(p => <option key={p.id} value={p.id}>{formatProfileName(p)}</option>)}
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Metric Type</label>
                    <select 
                      className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      value={newMetric.type}
                      onChange={(e) => setNewMetric({ ...newMetric, type: e.target.value as any })}
                    >
                      <option value="weight">Body Weight</option>
                      <option value="bp_systolic">Blood Pressure (Systolic)</option>
                      <option value="bp_diastolic">Blood Pressure (Diastolic)</option>
                      <option value="hba1c">HbA1c</option>
                      <option value="cholesterol">Total Cholesterol</option>
                      <option value="bmi">BMI</option>
                      <option value="fasting_sugar">Fasting Blood Sugar</option>
                      <option value="thyroid_tsh">Thyroid (TSH)</option>
                    </select>
                  </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Value</label>
                    <Input 
                      type="number" step="0.1" 
                      value={newMetric.value || ''} 
                      onChange={(e) => setNewMetric({ ...newMetric, value: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Unit</label>
                    <Input 
                      value={newMetric.unit} 
                      onChange={(e) => setNewMetric({ ...newMetric, unit: e.target.value })}
                      placeholder="e.g. kg, mg/dL"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Date</label>
                  <Input 
                    type="date" 
                    value={newMetric.date} 
                    onChange={(e) => setNewMetric({ ...newMetric, date: e.target.value })}
                    required
                  />
                </div>

                  <Button type="submit" className="w-full">
                    Save Metric
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
