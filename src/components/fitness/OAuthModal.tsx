'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, CheckCircle2, X, Loader2, Fingerprint, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

const PROVIDER_NAMES: Record<string, string> = {
  apple_health: 'Apple Health',
  google_fit: 'Google Fit',
  whoop: 'Whoop',
  garmin: 'Garmin Connect',
  fitbit: 'Fitbit',
  oura: 'Oura Ring',
  samsung_health: 'Samsung Health',
  polar: 'Polar Flow',
};

const PROVIDER_PERMISSIONS: Record<string, string[]> = {
  apple_health: ['Steps & Distance', 'Heart Rate & HRV', 'Sleep Analysis', 'Workouts & Activities', 'Blood Oxygen (SpO2)'],
  google_fit: ['Daily Activity', 'Heart Rate', 'Sleep', 'Nutrition Data'],
  whoop: ['Strain Score', 'Recovery Score', 'Sleep Stages', 'Heart Rate Variability'],
  garmin: ['GPS Activities', 'Heart Rate Zones', 'Body Battery', 'Stress Level', 'Sleep Data'],
  fitbit: ['Steps & Floors', 'Sleep Stages', 'SpO2 Monitoring', 'Active Zone Minutes'],
  oura: ['Readiness Score', 'Sleep Analysis', 'Body Temperature', 'Activity Goals'],
  samsung_health: ['Activity Tracking', 'Heart Rate', 'Stress Monitoring', 'Sleep'],
  polar: ['Training Load', 'HR Zones', 'Nightly Recharge', 'Sleep Analysis'],
};

const PROVIDER_ACCENT: Record<string, string> = {
  apple_health: '#FF2D55',
  google_fit: '#4285F4',
  whoop: '#14B8A6',
  garmin: '#3B82F6',
  fitbit: '#00B0B9',
  oura: '#8B5CF6',
  samsung_health: '#1428A0',
  polar: '#D32F2F',
};

type OAuthStep = 'permissions' | 'authenticating' | 'success';

interface OAuthModalProps {
  provider: string;
  isOpen: boolean;
  onClose: () => void;
  onAuthorize: () => Promise<{ redirectUrl?: string } | void>;
}

export function OAuthModal({ provider, isOpen, onClose, onAuthorize }: OAuthModalProps) {
  const [step, setStep] = useState<OAuthStep>('permissions');
  const [authProgress, setAuthProgress] = useState(0);
  const providerName = PROVIDER_NAMES[provider] || provider;
  const permissions = PROVIDER_PERMISSIONS[provider] || ['Health Data'];
  const accent = PROVIDER_ACCENT[provider] || '#3B82F6';

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setStep('permissions');
      setAuthProgress(0);
    }
  }, [isOpen]);

  const handleAuthorize = async () => {
    setStep('authenticating');
    setAuthProgress(30);
    
    // Actually connect
    const result = await onAuthorize();
    
    if (result && result.redirectUrl) {
      window.location.href = result.redirectUrl;
      return;
    }

    // Simulate the rest of the OAuth handshake for mock mode
    const stages = [
      { progress: 65, delay: 800 },
      { progress: 90, delay: 500 },
      { progress: 100, delay: 400 },
    ];

    for (const stage of stages) {
      await new Promise(r => setTimeout(r, stage.delay));
      setAuthProgress(stage.progress);
    }

    setStep('success');

    // Auto-close after success
    setTimeout(() => {
      onClose();
    }, 2000);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={step !== 'authenticating' ? onClose : undefined} />

        {/* Modal */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        >
          {/* Top accent bar */}
          <div className="h-1" style={{ backgroundColor: accent }} />

          {/* Close button */}
          {step !== 'authenticating' && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="p-6">
            {step === 'permissions' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Header */}
                <div className="text-center space-y-3">
                  <div className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${accent}15` }}>
                    <Shield className="w-7 h-7" style={{ color: accent }} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Connect {providerName}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      <span className="font-semibold text-foreground">HealthyFamily</span> is requesting access to your {providerName} data
                    </p>
                  </div>
                </div>

                {/* Permissions list */}
                <div className="bg-muted/50 rounded-xl border border-border/50 p-4 space-y-2.5">
                  <p className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Requested Permissions</p>
                  {permissions.map((perm, i) => (
                    <motion.div
                      key={perm}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: accent }} />
                      <span className="text-sm text-foreground">{perm}</span>
                    </motion.div>
                  ))}
                </div>

                {/* Security notice */}
                <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Your data is encrypted end-to-end. HealthyFamily will only read health metrics — we never modify or delete your {providerName} data.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 h-11"
                    onClick={onClose}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1 h-11 font-bold text-white gap-2"
                    style={{ backgroundColor: accent }}
                    onClick={handleAuthorize}
                  >
                    <Fingerprint className="w-4 h-4" />
                    Authorize
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 'authenticating' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-8 space-y-6 text-center"
              >
                <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center" style={{ backgroundColor: `${accent}15` }}>
                  <Loader2 className="w-8 h-8 animate-spin" style={{ color: accent }} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-foreground">Establishing Secure Connection</h3>
                  <p className="text-sm text-muted-foreground">
                    {authProgress < 30 && 'Initiating OAuth handshake...'}
                    {authProgress >= 30 && authProgress < 65 && 'Verifying credentials with ' + providerName + '...'}
                    {authProgress >= 65 && authProgress < 90 && 'Exchanging access tokens...'}
                    {authProgress >= 90 && 'Syncing initial health data...'}
                  </p>
                </div>
                {/* Progress bar */}
                <div className="max-w-xs mx-auto">
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: accent }}
                      initial={{ width: '0%' }}
                      animate={{ width: `${authProgress}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-2">{authProgress}% complete</p>
                </div>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-8 space-y-4 text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
                  className="mx-auto w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center"
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </motion.div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-foreground">Connected Successfully!</h3>
                  <p className="text-sm text-muted-foreground">
                    {providerName} is now syncing data to your HealthyFamily dashboard.
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
