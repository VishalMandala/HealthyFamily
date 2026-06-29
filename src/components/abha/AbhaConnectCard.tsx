'use client';

import React, { useState } from 'react';
import { Shield, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useProfileStore } from '@/lib/store';
import { AbhaOtpModal } from './AbhaOtpModal';

export function AbhaConnectCard() {
  const { profiles, selectedProfileId } = useProfileStore();
  const currentProfile = profiles.find(p => p.id === selectedProfileId) || (profiles.length > 0 ? profiles[0] : null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // If ABHA is linked, show linked state
  const isLinked = currentProfile?.isAbhaLinked;

  return (
    <>
      <Card className="card-healthcare">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-500" />
            <CardTitle className="text-sm font-semibold">Ayushman Bharat Health Account</CardTitle>
          </div>
          <CardDescription>
            Link your ABHA ID to automatically sync medical records, prescriptions, and lab reports from government-verified hospitals into your Health Vault.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLinked ? (
            <div className="flex items-center justify-between p-4 bg-emerald-50/50 rounded-lg border border-emerald-100">
              <div>
                <p className="text-sm font-medium text-emerald-800">ABHA Linked Successfully</p>
                <p className="text-sm text-emerald-600 font-mono mt-1">{currentProfile.abhaNumber}</p>
              </div>
              <Button variant="outline" size="sm" className="text-emerald-700 bg-white" onClick={() => alert('Records are synced automatically.')}>
                Sync Now
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-700">Not Linked</p>
                <p className="text-xs text-slate-500 mt-1">Connect using your 14-digit ABHA Number</p>
              </div>
              <Button size="sm" className="gap-2" onClick={() => setIsModalOpen(true)}>
                <Plus className="w-4 h-4" />
                Link ABHA
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AbhaOtpModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}
