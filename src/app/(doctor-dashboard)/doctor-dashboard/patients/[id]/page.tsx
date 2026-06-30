'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPatientDetails, getPatientDocuments, getPatientHealthTrends, generatePatientAISummary, getPatientTimeline } from '@/app/actions/doctorDashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Activity, Pill, CalendarDays, Loader2, FileText, Download, User, Sparkles, TrendingUp, Microscope, FlaskConical } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

export default function PatientDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!id || typeof id !== 'string') return;
      
      const res = await getPatientDetails(id);
      if (!res.success) {
        toast.error(res.error || 'Failed to load patient details');
        router.push('/doctor-dashboard/patients');
        return;
      }
      
      const docRes = await getPatientDocuments(id);
      if (docRes.success) {
        setDocuments(docRes.documents || []);
      }
      
      const trendsRes = await getPatientHealthTrends(id);
      if (trendsRes.success) {
        setTrends(trendsRes.data || []);
      }
      
      const timelineRes = await getPatientTimeline(id);
      if (timelineRes.success) {
        setTimeline(timelineRes.timeline || []);
      }
      
      setData(res);
      setLoading(false);
    }
    
    loadData();
  }, [id, router]);

  const handleGenerateSummary = async () => {
    if (!id || typeof id !== 'string') return;
    setGeneratingAi(true);
    const res = await generatePatientAISummary(id);
    if (res.success) {
      setAiSummary(res.summary || null);
      toast.success("AI Summary generated successfully");
    } else {
      toast.error(res.error || "Failed to generate AI summary");
    }
    setGeneratingAi(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Retrieving secure health records...</p>
      </div>
    );
  }

  const { patient, metrics, medications, appointments } = data;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            {patient.name}
            <Badge variant="secondary" className="bg-green-100 text-green-700">Active Link</Badge>
          </h1>
          <p className="text-muted-foreground mt-1">
            {patient.age || 'Age Unknown'} · {patient.gender} · Blood Type: {patient.blood_group || 'Unknown'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="mb-6 flex-wrap h-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline" className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4 text-indigo-500" /> Longitudinal Timeline</TabsTrigger>
          <TabsTrigger value="trends" className="flex items-center gap-1.5"><TrendingUp className="w-4 h-4" /> Trends</TabsTrigger>
          <TabsTrigger value="ai-insights" className="flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-500" /> AI Insights</TabsTrigger>
          <TabsTrigger value="documents">Health Vault</TabsTrigger>
          <TabsTrigger value="consultations">Consultations</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Health Metrics */}
            <Card className="card-healthcare">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-primary" />
                  Recent Health Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                {metrics.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6">No recent metrics recorded.</p>
                ) : (
                  <div className="space-y-4">
                    {metrics.slice(0, 5).map((m: any) => (
                      <div key={m.id} className="flex justify-between items-center p-3 rounded-lg border bg-card/50">
                        <div>
                          <p className="font-medium capitalize">{m.type?.replace('_', ' ')}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(m.date || m.recorded_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-bold">{m.value}</span>
                          <span className="text-sm text-muted-foreground ml-1">{m.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Current Medications */}
            <Card className="card-healthcare">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Pill className="w-5 h-5 text-primary" />
                  Current Medications
                </CardTitle>
              </CardHeader>
              <CardContent>
                {medications.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6">No active medications.</p>
                ) : (
                  <div className="space-y-4">
                    {medications.map((med: any) => (
                      <div key={med.id} className="p-3 rounded-lg border bg-card/50">
                        <p className="font-medium text-primary">{med.name}</p>
                        <p className="text-sm text-muted-foreground mt-1">{med.dosage} · {med.frequency}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents">
          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Health Vault Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {documents.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-muted-foreground">No documents uploaded to this patient's Health Vault.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {documents.map((doc: any) => (
                    <div key={doc.id} className="flex items-start justify-between p-4 rounded-xl border bg-card/50 hover:bg-muted/50 transition-colors">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">{doc.title}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="capitalize text-xs">
                              {doc.category}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(doc.date).toLocaleDateString()}
                            </span>
                          </div>
                          {doc.ai_summary && (
                            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                              {doc.ai_summary}
                            </p>
                          )}
                        </div>
                      </div>
                      <a 
                        href={doc.file_url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="p-2 text-muted-foreground hover:text-primary transition-colors bg-background rounded-full border shadow-sm"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="consultations">
          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-primary" />
                Past Consultations with You
              </CardTitle>
            </CardHeader>
            <CardContent>
              {appointments.length === 0 ? (
                <p className="text-muted-foreground text-center py-6">No previous consultations.</p>
              ) : (
                <div className="divide-y">
                  {appointments.map((apt: any) => (
                    <div key={apt.id} className="py-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{apt.title || 'General Consultation'}</p>
                        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                          {new Date(apt.date_time).toLocaleDateString()} at {new Date(apt.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-muted">{apt.type}</span>
                        </p>
                      </div>
                      <Badge variant={apt.status === 'completed' ? 'secondary' : 'default'} className={apt.status === 'completed' ? 'bg-green-100 text-green-700' : ''}>
                        {apt.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends">
          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Vitals History (6 Months)
              </CardTitle>
              <CardDescription>Visualizing blood pressure and resting heart rate trends.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[350px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trends} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} domain={['dataMin - 10', 'dataMax + 10']} />
                    <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} domain={['dataMin - 5', 'dataMax + 5']} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Line yAxisId="left" type="monotone" dataKey="sys" name="Systolic BP" stroke="#EF4444" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    <Line yAxisId="left" type="monotone" dataKey="dia" name="Diastolic BP" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} />
                    <Line yAxisId="right" type="monotone" dataKey="heartRate" name="Heart Rate" stroke="#2563EB" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai-insights">
          <Card className="card-healthcare overflow-hidden border-amber-200/50 shadow-amber-500/5">
            <div className="absolute top-0 right-0 p-32 bg-amber-500/5 blur-3xl rounded-full pointer-events-none -mr-16 -mt-16" />
            <CardHeader className="relative z-10">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Gemini AI Clinical Summary
              </CardTitle>
              <CardDescription>
                Generate an intelligent, 3-bullet summary of the patient's entire recent history, lab results, and prescriptions.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              {!aiSummary && !generatingAi && (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mb-6 ring-4 ring-amber-50">
                    <Sparkles className="w-8 h-8 text-amber-500" />
                  </div>
                  <h4 className="text-lg font-bold text-foreground mb-2">Ready to generate summary</h4>
                  <p className="text-sm text-muted-foreground max-w-sm mb-8">
                    Our AI assistant will securely read the patient's records and provide a concise clinical brief.
                  </p>
                  <Button 
                    onClick={handleGenerateSummary} 
                    className="bg-amber-500 hover:bg-amber-600 text-white gap-2 h-11 px-8 rounded-full shadow-lg shadow-amber-500/20"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate Summary
                  </Button>
                </div>
              )}
              
              {generatingAi && (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <Loader2 className="w-10 h-10 animate-spin text-amber-500 mb-4" />
                  <p className="text-lg font-medium animate-pulse text-foreground">Analyzing patient history...</p>
                  <p className="text-sm text-muted-foreground mt-2">Reading past consultations and prescriptions</p>
                </div>
              )}

              {aiSummary && !generatingAi && (
                <div className="space-y-6">
                  <div className="p-6 rounded-2xl bg-amber-50/50 border border-amber-100 prose prose-amber max-w-none">
                    <div dangerouslySetInnerHTML={{ __html: aiSummary.replace(/\n/g, '<br />').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                  </div>
                  
                  <div className="flex justify-end">
                    <Button 
                      variant="outline" 
                      onClick={handleGenerateSummary}
                      className="gap-2 text-muted-foreground border-border hover:bg-muted"
                    >
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      Regenerate
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-6 animate-in fade-in duration-300">
          <Card className="border-border/60 shadow-sm relative overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-indigo-600" />
                Patient Health Timeline
              </CardTitle>
              <CardDescription>
                Chronological unified record of medical visits, lab tests, radiology results, and vitals.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <div className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center">
                  <Activity className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="font-semibold text-lg text-slate-700">No medical events recorded</p>
                  <p className="text-sm mt-1 max-w-xs">There are no visits, lab tests, or radiology scans linked to this patient yet.</p>
                </div>
              ) : (
                <div className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-4 md:ml-6 pl-6 md:pl-8 space-y-8">
                  {timeline.map((item, idx) => {
                    const isUrgent = item.severity === 'urgent';
                    const isWarning = item.severity === 'warning';
                    
                    return (
                      <div key={item.id || idx} className="relative group animate-in fade-in duration-500">
                        {/* Bullet Icon indicator */}
                        <span className={`absolute -left-[43px] md:-left-[51px] top-1 rounded-full p-2.5 shadow-sm border transition-transform group-hover:scale-110 flex items-center justify-center ${
                          item.type === 'visit' 
                            ? 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/30' 
                            : item.type === 'radiology' 
                              ? 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/30' 
                              : item.type === 'lab' 
                                ? 'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/30' 
                                : 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/30'
                        }`}>
                          {item.type === 'visit' && <CalendarDays className="w-4 h-4" />}
                          {item.type === 'radiology' && <Microscope className="w-4 h-4" />}
                          {item.type === 'lab' && <FlaskConical className="w-4 h-4" />}
                          {item.type === 'metric' && <Activity className="w-4 h-4" />}
                        </span>

                        <div className={`p-5 rounded-2xl border transition-all ${
                          isUrgent 
                            ? 'border-red-200 bg-red-50/10 shadow-sm shadow-red-50' 
                            : isWarning
                              ? 'border-amber-200 bg-amber-50/10 shadow-sm shadow-amber-50'
                              : 'border-slate-150 hover:border-slate-200 bg-card hover:shadow-sm'
                        }`}>
                          {/* Time & Title info header */}
                          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 mb-3">
                            <div>
                              <span className="text-xs font-semibold text-slate-400 block mb-0.5">
                                {new Date(item.date).toLocaleDateString(undefined, { 
                                  weekday: 'long', 
                                  year: 'numeric', 
                                  month: 'long', 
                                  day: 'numeric' 
                                })}
                              </span>
                              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                {item.title}
                                {isUrgent && (
                                  <Badge variant="destructive" className="animate-pulse">Critical Alert</Badge>
                                )}
                                {isWarning && (
                                  <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200">Attention Needed</Badge>
                                )}
                              </h3>
                              <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                            </div>
                            
                            <span className={`text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-full ${
                              item.type === 'visit' 
                                ? 'bg-blue-100 text-blue-800' 
                                : item.type === 'radiology' 
                                  ? 'bg-rose-100 text-rose-800' 
                                  : item.type === 'lab' 
                                    ? 'bg-amber-100 text-amber-800' 
                                    : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {item.type}
                            </span>
                          </div>

                          {/* Event-specific details rendering */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/50 text-sm text-slate-700">
                            {item.type === 'visit' && (
                              <div className="space-y-2">
                                {item.details.diagnosis && (
                                  <p><b>Diagnosis:</b> <span className="text-indigo-600 dark:text-indigo-400 font-bold">{item.details.diagnosis}</span></p>
                                )}
                                {item.details.notes && (
                                  <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-100/50 text-slate-600 leading-normal">
                                    {item.details.notes}
                                  </div>
                                )}
                                {item.details.prescriptions && item.details.prescriptions.length > 0 && (
                                  <div className="space-y-1">
                                    <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Prescriptions Issued</span>
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                      {item.details.prescriptions.map((m: any, i: number) => (
                                        <Badge key={i} variant="secondary" className="px-2.5 py-1 text-xs">
                                          {m.name} ({m.dosage}) - {m.frequency}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {item.type === 'radiology' && (
                              <div className="space-y-2">
                                {item.details.clinical_indication && (
                                  <p><b>Indication:</b> {item.details.clinical_indication}</p>
                                )}
                                <div className="p-3 bg-rose-50/20 dark:bg-rose-950/5 border border-rose-100 rounded-xl space-y-1">
                                  <p className="text-xs text-rose-800 font-bold uppercase tracking-wider">Findings</p>
                                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm">{item.details.findings}</p>
                                </div>
                                {item.details.impression && (
                                  <p><b>Impression:</b> <span className="font-semibold text-slate-800 dark:text-slate-200">{item.details.impression}</span></p>
                                )}
                              </div>
                            )}

                            {item.type === 'lab' && (
                              <div className="space-y-2">
                                <div className="flex justify-between items-center bg-amber-50/20 dark:bg-amber-950/5 p-3 rounded-xl border border-amber-100">
                                  <div>
                                    <span className="text-xs text-amber-800 font-bold uppercase tracking-wider block">Lab Order Status</span>
                                    <span className="capitalize text-sm font-semibold">{item.details.status}</span>
                                  </div>
                                  {item.details.category && (
                                    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">{item.details.category}</Badge>
                                  )}
                                </div>
                                {item.details.report && (
                                  <div className="flex items-center justify-between p-2.5 bg-white border rounded-lg text-xs">
                                    <span className="font-semibold">Lab Report Attachment</span>
                                    {item.details.report.file_url && (
                                      <a 
                                        href={item.details.report.file_url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-indigo-600 hover:underline flex items-center gap-1 font-bold"
                                      >
                                        <Download className="w-3.5 h-3.5" /> View PDF
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {item.type === 'metric' && (
                              <div className="flex flex-wrap gap-2">
                                {item.details.metrics.map((m: any, i: number) => (
                                  <div key={i} className="px-3 py-2 bg-emerald-50/30 dark:bg-emerald-950/5 border border-emerald-100 rounded-xl text-center min-w-[100px] flex-1">
                                    <span className="text-[10px] text-emerald-800 dark:text-emerald-500 font-bold block uppercase tracking-wider">{m.type?.replace('_', ' ')}</span>
                                    <span className="text-base font-bold text-slate-800 dark:text-slate-200 block mt-0.5">{m.value} {m.unit}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
