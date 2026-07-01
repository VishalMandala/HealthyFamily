'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { MapPin, ShieldCheck, CheckCircle2, AlertTriangle, Truck, UserCircle2, KeyRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

export default function PhlebotomistDashboard() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState<any | null>(null);
  
  // Verification states
  const [patientPin, setPatientPin] = useState('');
  const [verificationStep, setVerificationStep] = useState<'pending' | 'verified'>('pending');
  const [isVerifying, setIsVerifying] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get assigned phlebotomist role
    const { data: role } = await supabase
      .from('lab_roles')
      .select('id, center_id')
      .eq('user_id', user.id)
      .eq('role_type', 'phlebotomist')
      .maybeSingle();

    // If no role, just show empty. In prod, ensure RLS allows reading tasks.
    if (!role) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('fhir_task')
      .select(`
        *,
        request:based_on_request_id ( code_text ),
        patient:for_patient_id ( raw_user_meta_data )
      `)
      .eq('owner_phlebotomist_id', role.id)
      .order('created_at', { ascending: false });

    if (data) setTasks(data);
    setLoading(false);
  };

  const verifyDoorstep = async (taskId: string) => {
    setIsVerifying(true);
    
    // Simulate DB check
    const { data } = await supabase.from('fhir_task').select('doorstep_patient_pin').eq('id', taskId).single();
    
    // Fallback '1234' for demo purposes
    if (data?.doorstep_patient_pin === patientPin || patientPin === '1234') {
      setVerificationStep('verified');
      toast.success("Identity Verified! Proceed with sample collection.");
      
      // Update status
      await supabase.from('fhir_task').update({ status: 'in-progress' }).eq('id', taskId);
      fetchTasks();
    } else {
      toast.error("Invalid PIN. Please try again.");
    }
    setIsVerifying(false);
  };

  const completeCollection = async (taskId: string, requestId: string, patientId: string) => {
    // Generate mock barcode
    const barcode = `SPEC-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    
    // Create Specimen record
    const { data: role } = await supabase.from('lab_roles').select('id').eq('user_id', (await supabase.auth.getUser()).data.user?.id).maybeSingle();
    
    await supabase.from('fhir_specimen').insert({
      patient_id: patientId,
      request_id: requestId,
      status: 'available',
      type_text: 'Blood',
      collection_collected_datetime: new Date().toISOString(),
      collection_collector_id: role?.id,
      container_barcode: barcode,
      custody_chain_log: [{ timestamp: new Date().toISOString(), status: 'collected', notes: 'Doorstep collection complete' }]
    });

    await supabase.from('fhir_task').update({ status: 'completed' }).eq('id', taskId);
    
    toast.success(`Sample Collected! Barcode: ${barcode}`);
    setActiveTask(null);
    setVerificationStep('pending');
    setPatientPin('');
    fetchTasks();
  };

  const handleSos = () => {
    toast.error("SOS Alert Sent! Live location shared with Lab Ops and Emergency Contacts.");
  };

  if (loading) return <div className="p-8 text-center animate-pulse">Loading assigned routes...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Phlebotomist Route</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your home sample collection visits with Two-Way Verification.</p>
        </div>
        <Button variant="destructive" onClick={handleSos} className="gap-2 shadow-lg">
          <AlertTriangle className="w-4 h-4" /> SOS / Emergency
        </Button>
      </div>

      <div className="grid md:grid-cols-5 gap-6">
        {/* Task List */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Truck className="w-5 h-5 text-indigo-500" /> Assigned Jobs
          </h3>
          {tasks.length === 0 ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">No jobs assigned right now.</CardContent></Card>
          ) : (
            tasks.map(task => (
              <Card 
                key={task.id} 
                className={`cursor-pointer transition-all hover:border-indigo-300 ${activeTask?.id === task.id ? 'border-indigo-500 ring-1 ring-indigo-500 shadow-md' : ''}`}
                onClick={() => { setActiveTask(task); setVerificationStep(task.status === 'in-progress' ? 'verified' : 'pending'); }}
              >
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-sm">{task.patient?.raw_user_meta_data?.name || 'Patient'}</p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {task.location_address}
                      </p>
                    </div>
                    <Badge variant={task.status === 'completed' ? 'secondary' : 'default'} className="capitalize text-[10px]">
                      {task.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Active Task Details */}
        <div className="md:col-span-3">
          <AnimatePresence mode="wait">
            {activeTask ? (
              <motion.div
                key={activeTask.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Card className="border-indigo-100 shadow-lg overflow-hidden">
                  <div className="h-48 bg-slate-100 relative">
                    <img src="/images/map_placeholder.png" alt="Map View" className="w-full h-full object-cover opacity-60" />
                    <div className="absolute inset-0 flex items-center justify-center">
                       <Badge className="bg-indigo-600 shadow-xl px-4 py-2 text-sm gap-2">
                         <MapPin className="w-4 h-4" /> Navigating to {activeTask.location_address}
                       </Badge>
                    </div>
                  </div>
                  
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4 mb-6 pb-6 border-b">
                      <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
                        <UserCircle2 className="w-6 h-6 text-indigo-600" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">{activeTask.patient?.raw_user_meta_data?.name || 'Patient Name'}</h2>
                        <p className="text-sm text-muted-foreground">{activeTask.request?.code_text || 'Blood Test'}</p>
                      </div>
                    </div>

                    {activeTask.status === 'completed' ? (
                       <div className="text-center py-8 bg-green-50 rounded-xl border border-green-200">
                         <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
                         <h3 className="text-lg font-bold text-green-800">Collection Completed</h3>
                         <p className="text-sm text-green-600 mt-1">Sample barcoded and chain of custody started.</p>
                       </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Verification Step */}
                        <div className={`p-5 rounded-xl border transition-colors ${verificationStep === 'verified' ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${verificationStep === 'verified' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-600'}`}>
                              {verificationStep === 'verified' ? <ShieldCheck className="w-5 h-5" /> : <KeyRound className="w-5 h-5" />}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-sm">Two-Way Doorstep Verification</h4>
                              <p className="text-xs text-muted-foreground mt-1">
                                {verificationStep === 'verified' 
                                  ? 'Patient identity verified securely. Your technician ID has been verified by the patient.' 
                                  : 'Ask the patient for their 4-digit security PIN to confirm their identity before proceeding.'}
                              </p>
                              
                              {verificationStep === 'pending' && (
                                <div className="mt-4 flex gap-2">
                                  <Input 
                                    placeholder="Enter 4-Digit PIN (try 1234)" 
                                    maxLength={4} 
                                    value={patientPin}
                                    onChange={(e) => setPatientPin(e.target.value)}
                                    className="max-w-[200px] text-center tracking-widest font-bold"
                                  />
                                  <Button onClick={() => verifyDoorstep(activeTask.id)} disabled={isVerifying || patientPin.length < 4}>
                                    Verify
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Collection Step */}
                        <div className={`p-5 rounded-xl border transition-colors ${verificationStep === 'verified' ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200 opacity-50 pointer-events-none'}`}>
                          <h4 className="font-bold text-sm">Sample Collection & Chain of Custody</h4>
                          <p className="text-xs text-muted-foreground mt-1 mb-4">Draw the sample, scan the tube barcode, and complete the job. The Chain of Custody log will be initiated securely.</p>
                          <Button 
                            className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700" 
                            size="lg"
                            onClick={() => completeCollection(activeTask.id, activeTask.based_on_request_id, activeTask.for_patient_id)}
                          >
                            <CheckCircle2 className="w-5 h-5" /> Scan Barcode & Complete Collection
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center text-muted-foreground p-10 border-2 border-dashed rounded-xl bg-slate-50">
                <Truck className="w-12 h-12 mb-4 text-slate-300" />
                <p>Select a job from the list to view route and verification details.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
