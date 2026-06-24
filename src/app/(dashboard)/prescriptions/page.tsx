'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText, Upload, Pill, AlertCircle, ChevronRight,
  Plus, Sparkles, Clock, CheckCircle2, CloudUpload, FileImage, Loader2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { usePrescriptionStore, useProfileStore, useMedicationStore, useActivityStore } from '@/lib/store';
import { AI_DISCLAIMER } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { formatProfileName } from '@/lib/utils';

export default function PrescriptionsPage() {
  const { analyses, analyzeAndAddPrescription } = usePrescriptionStore();
  const { addMedication } = useMedicationStore();
  const { profiles } = useProfileStore();
  const [mounted, setMounted] = useState(false);
  
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'analyzing' | 'done'>('idle');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => { 
    setMounted(true); 
    if (profiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(profiles[0].id);
    }
  }, [profiles, selectedProfileId]);

  if (!mounted) return <div className="animate-pulse"><div className="h-64 bg-muted rounded-xl" /></div>;

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(false); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file: File) => {
    if (!selectedProfileId) return;
    setUploadState('uploading');
    setUploadProgress(20);
    
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64String = reader.result as string;
        setUploadProgress(50);
        setUploadState('analyzing');
        
        try {
          const imageUrl = '/images/prescription-placeholder.png'; // Mock URL for display
          await analyzeAndAddPrescription(imageUrl, base64String, file.type, selectedProfileId);
          
          // Dispatch Activity
          const p = profiles.find(p => p.id === selectedProfileId);
          const profileName = p ? formatProfileName(p) : 'Family member';
          useActivityStore.getState().addActivity({
            id: crypto.randomUUID(),
            familyId: '',
            profileId: selectedProfileId,
            type: 'document-uploaded',
            title: `${profileName} uploaded a prescription`,
            description: `AI Extracted medicines from a new prescription.`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });

          setUploadState('done');
          setTimeout(() => {
            setUploadState('idle');
            setUploadProgress(0);
          }, 4000);
        } catch (err) {
          console.error(err);
          alert('Failed to analyze prescription. Check server logs.');
          setUploadState('idle');
        }
      };
      reader.onerror = () => {
        alert('Failed to read file');
        setUploadState('idle');
      };
    } catch (err) {
      console.error(err);
      setUploadState('idle');
    }
  };

  const handleAddToTracker = async (med: any, profileId: string) => {
    try {
      await addMedication({
        id: crypto.randomUUID(),
        profileId,
        name: med.name,
        dosage: med.dosage,
        frequency: med.frequency,
        purpose: med.purpose,
        timesOfDay: [],
        startDate: new Date().toISOString().split('T')[0],
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      alert(`${med.name} added to your Medication Tracker!`);
    } catch (e) {
      console.error(e);
      alert('Failed to add medication.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Profile Selection & Upload area */}
      <Card className="card-healthcare overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 sm:p-6 border-b border-border bg-muted/20">
            <h3 className="text-sm font-semibold text-foreground mb-3">Who is this prescription for?</h3>
            <div className="flex flex-wrap gap-2">
              {profiles.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProfileId(p.id)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300",
                    selectedProfileId === p.id 
                      ? "bg-primary text-primary-foreground shadow-md" 
                      : "bg-background border border-border text-muted-foreground hover:border-primary/50"
                  )}
                >
                  {formatProfileName(p)}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {uploadState === 'idle' && (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'relative border-2 border-dashed rounded-2xl p-8 lg:p-12 text-center cursor-pointer transition-all duration-300',
                  isDragOver
                    ? 'border-[#2563EB] bg-[#2563EB]/5 scale-[1.02]'
                    : 'border-border hover:border-[#2563EB]/50 hover:bg-muted/30'
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <CloudUpload className={cn(
                  'w-12 h-12 mx-auto mb-4 transition-colors',
                  isDragOver ? 'text-[#2563EB]' : 'text-muted-foreground'
                )} />
                <h3 className="text-base font-semibold text-foreground">
                  {isDragOver ? 'Drop prescription here!' : 'Drag & drop a prescription'}
                </h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Upload an image and AI will extract medicines, dosage, and explain their purpose
                </p>
                <Button className="mt-6 gap-2" variant="outline">
                  <Upload className="w-4 h-4" /> Browse Files
                </Button>
              </div>
            )}

            {(uploadState === 'uploading' || uploadState === 'analyzing') && (
              <div className="py-12 text-center space-y-6">
                <div className="relative w-20 h-20 mx-auto">
                  <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" />
                  <div className="relative bg-primary text-white w-20 h-20 rounded-full flex items-center justify-center shadow-lg">
                    {uploadState === 'uploading' ? (
                      <CloudUpload className="w-8 h-8 animate-bounce" />
                    ) : (
                      <Sparkles className="w-8 h-8 animate-spin-slow" />
                    )}
                  </div>
                </div>
                
                <div className="max-w-xs mx-auto space-y-2">
                  <h3 className="text-lg font-bold text-foreground">
                    {uploadState === 'uploading' ? 'Uploading safely...' : 'AI is extracting data...'}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {uploadState === 'uploading' ? 'Encrypting and securing your document' : 'Identifying medicines, dosages, and cross-checking side effects'}
                  </p>
                  
                  {uploadState === 'uploading' && (
                    <div className="h-2 bg-muted rounded-full mt-4 overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {uploadState === 'done' && (
              <div className="py-12 text-center space-y-4 animate-fade-in">
                <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Analysis Complete!</h3>
                  <p className="text-sm text-muted-foreground">The prescription has been successfully digitized.</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* AI Disclaimer */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/20">
        <AlertCircle className="w-4 h-4 text-[#F59E0B] mt-0.5 flex-shrink-0" />
        <p className="text-xs text-muted-foreground">
          <strong className="text-foreground">AI-powered analysis.</strong> {AI_DISCLAIMER}
        </p>
      </div>

      {/* Past analyses */}
      <div>
        <h3 className="text-base font-semibold text-foreground mb-4">Analyzed Prescriptions</h3>
        <div className="space-y-4">
          {analyses.map((analysis) => {
            const profile = profiles.find(p => p.id === analysis.profileId);
            return (
              <Card key={analysis.id} className="card-healthcare">
                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">
                        {analysis.doctorName ? `Dr. ${analysis.doctorName.replace('Dr. ', '')}` : 'Prescription'}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {profile ? formatProfileName(profile) : 'Unknown'} · {format(new Date(analysis.date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary">
                      <Sparkles className="w-3 h-3 mr-1" /> AI Analyzed
                    </Badge>
                  </div>

                  {/* Medicines */}
                  <div className="space-y-3">
                    {analysis.medicines.map((med, idx) => (
                      <div key={med.id} className="p-3 rounded-lg bg-muted/50">
                        <div className="flex items-start gap-3">
                          <div className="p-1.5 rounded-lg bg-primary/10 flex-shrink-0 mt-0.5">
                            <Pill className="w-3.5 h-3.5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <h5 className="text-sm font-semibold text-foreground">{med.name}</h5>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                              <Badge variant="outline" className="text-[10px]">💊 {med.dosage}</Badge>
                              <Badge variant="outline" className="text-[10px]">🔄 {med.frequency}</Badge>
                              <Badge variant="outline" className="text-[10px]">📅 {med.duration}</Badge>
                            </div>
                            {med.purpose && (
                              <p className="text-xs text-muted-foreground mt-2">
                                <strong>Purpose:</strong> {med.purpose}
                              </p>
                            )}
                            {med.sideEffects && med.sideEffects.length > 0 && (
                              <p className="text-xs text-muted-foreground mt-1">
                                <strong>Side effects:</strong> {med.sideEffects.join(', ')}
                              </p>
                            )}
                            {med.instructions && (
                              <p className="text-xs text-primary mt-1">
                                📝 {med.instructions}
                              </p>
                            )}
                            <Button 
                              variant="secondary" 
                              size="sm" 
                              className="mt-3 w-full sm:w-auto h-8 text-xs bg-primary/10 text-primary hover:bg-primary/20"
                              onClick={() => handleAddToTracker(med, analysis.profileId)}
                            >
                              <Plus className="w-3 h-3 mr-1" /> Add to Tracker
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* AI Notes */}
                  {analysis.aiNotes && (
                    <>
                      <Separator className="my-4" />
                      <div className="flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-muted-foreground">{analysis.aiNotes}</p>
                      </div>
                    </>
                  )}

                  {/* Disclaimer */}
                  <p className="text-[10px] text-muted-foreground/60 mt-3 italic">
                    {analysis.disclaimer}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
