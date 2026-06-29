'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPatientDetails, getPatientDocuments, getPatientHealthTrends, generatePatientAISummary } from '@/app/actions/doctorDashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Activity, Pill, CalendarDays, Loader2, FileText, Download, User, Sparkles, TrendingUp } from 'lucide-react';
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
      </Tabs>
    </div>
  );
}
