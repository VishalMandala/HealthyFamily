'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPatientDetails } from '@/app/actions/doctorDashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Activity, Pill, CalendarDays, Loader2, User } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

export default function PatientDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    async function loadData() {
      if (!id || typeof id !== 'string') return;
      
      const res = await getPatientDetails(id);
      if (!res.success) {
        toast.error(res.error || 'Failed to load patient details');
        router.push('/doctor-dashboard/patients');
        return;
      }
      
      setData(res);
      setLoading(false);
    }
    
    loadData();
  }, [id, router]);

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
            {patient.age} years old · {patient.gender} · Blood Type: {patient.blood_type || 'Unknown'}
          </p>
        </div>
      </div>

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
                      <p className="font-medium capitalize">{m.metric_type.replace('_', ' ')}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(m.recorded_at).toLocaleDateString()}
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

        {/* Appointment History */}
        <Card className="card-healthcare md:col-span-2">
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
      </div>
    </div>
  );
}
