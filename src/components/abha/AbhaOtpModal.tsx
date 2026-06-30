'use client';

import React, { useState } from 'react';
import { Shield, ShieldAlert, Loader2, FileText, CheckCircle2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useProfileStore } from '@/lib/store';
import { Progress } from '@/components/ui/progress';

export function AbhaOtpModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { profiles, selectedProfileId, updateProfile } = useProfileStore();
  const currentProfile = profiles.find(p => p.id === selectedProfileId) || (profiles.length > 0 ? profiles[0] : null);
  const [step, setStep] = useState<'init' | 'otp' | 'syncing' | 'success' | 'sync-failed'>('init');
  const [abhaNumber, setAbhaNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [txnId, setTxnId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);

  const handleSendOtp = async () => {
    if (typeof window !== 'undefined' && !navigator.onLine) {
      toast.error('No internet connection. Please verify your network.');
      return;
    }

    if (abhaNumber.length < 14) {
      toast.error('Please enter a valid 14-digit ABHA Number');
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch('/api/abha/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ abha_number: abhaNumber, profileId: currentProfile?.id })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      
      setTxnId(data.txnId || 'mock_txn');
      setStep('otp');
      toast.success('OTP sent to registered mobile number');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (typeof window !== 'undefined' && !navigator.onLine) {
      toast.error('No internet connection. Please verify your network.');
      return;
    }

    if (otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch('/api/abha/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp, txnId, profileId: currentProfile?.id, abhaNumber })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      
      // Update local profile state if needed (or fetch from DB)
      if (currentProfile) {
         updateProfile(currentProfile.id, { isAbhaLinked: true, abhaNumber });
      }
      
      setStep('syncing');
      startSync();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const startSync = async () => {
    if (typeof window !== 'undefined' && !navigator.onLine) {
      setStep('sync-failed');
      return;
    }

    setSyncProgress(0);
    setStep('syncing');

    // Simulate syncing progress while the API pulls data
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setSyncProgress(progress);
      if (progress >= 90) clearInterval(interval);
    }, 400);

    try {
      const syncRes = await fetch('/api/abha/sync-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: currentProfile?.id })
      });
      
      if (syncRes.ok) {
        clearInterval(interval);
        setSyncProgress(100);
        setTimeout(() => setStep('success'), 600);
      } else {
        throw new Error('Sync failed');
      }
    } catch (err) {
      clearInterval(interval);
      setStep('sync-failed');
    }
  };

  const resetAndClose = () => {
    setTimeout(() => {
      setStep('init');
      setAbhaNumber('');
      setOtp('');
      setSyncProgress(0);
    }, 300);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && resetAndClose()}>
      <DialogContent className="sm:max-w-md border-0 shadow-2xl bg-white/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-500" />
            ABHA Integration
          </DialogTitle>
          <DialogDescription>
            {step === 'init' && "Link your Ayushman Bharat Health Account to securely import your medical history."}
            {step === 'otp' && "Enter the OTP sent to your Aadhaar-linked mobile number."}
            {step === 'syncing' && "Securely downloading your longitudinal health records..."}
            {step === 'success' && "ABHA Linked Successfully!"}
            {step === 'sync-failed' && "ABHA linked, but sync failed."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {step === 'init' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">ABHA Number</label>
                <Input 
                  placeholder="14-digit ABHA Number" 
                  value={abhaNumber}
                  onChange={(e) => setAbhaNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 14))}
                />
              </div>
              <Button className="w-full" onClick={handleSendOtp} disabled={isLoading || abhaNumber.length < 14}>
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Send OTP
              </Button>
            </div>
          )}

          {step === 'otp' && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Enter 6-digit OTP</label>
                <Input 
                  type="text"
                  maxLength={6}
                  placeholder="------" 
                  className="text-center tracking-[0.5em] text-lg font-mono"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </div>
              <Button className="w-full" onClick={handleVerifyOtp} disabled={isLoading || otp.length !== 6}>
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Verify & Link
              </Button>
            </div>
          )}

          {step === 'syncing' && (
            <div className="space-y-6 py-6 text-center animate-in fade-in">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-emerald-600 animate-pulse" />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Connecting to ABDM Network...</p>
                <Progress value={syncProgress} className="h-2" />
              </div>
            </div>
          )}

          {step === 'sync-failed' && (
            <div className="space-y-6 py-6 text-center animate-in zoom-in-95">
              <div className="mx-auto w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center">
                <ShieldAlert className="w-10 h-10 text-amber-600" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-slate-900">ABHA Linked, Sync Pending</h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Your ABHA ID was successfully linked to your profile, but we encountered a network issue trying to sync records from ABDM.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Button className="w-full" onClick={startSync}>
                  Retry Sync
                </Button>
                <Button variant="outline" className="w-full" onClick={() => setStep('success')}>
                  Skip for Now
                </Button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="space-y-6 py-6 text-center animate-in zoom-in-95">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-slate-900">Records Synced!</h3>
                <p className="text-sm text-slate-500">Your health records are now available in your Health Vault.</p>
              </div>
              <Button className="w-full" onClick={resetAndClose}>
                Go to Health Vault
              </Button>
            </div>
          )}
        </div>
        
        {step === 'init' && (
          <div className="flex items-center gap-2 p-3 bg-blue-50/50 rounded-lg border border-blue-100 mt-2">
            <ShieldAlert className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <p className="text-[11px] text-blue-700 leading-tight">
              By linking your ABHA, you consent to securely fetch and store your medical records (FHIR bundles) locally on your device for analysis.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
