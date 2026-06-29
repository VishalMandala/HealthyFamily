'use client';

import React, { useEffect } from 'react';
import { useEmergencySync, OfflineEmergencyData } from '@/hooks/useEmergencySync';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShieldAlert, WifiOff, Phone, Droplet, HeartPulse, Activity } from 'lucide-react';

export default function EmergencyVaultPage() {
  const { isOnline, offlineData, syncing, forceSync } = useEmergencySync();

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-red-600 flex items-center gap-2">
            <ShieldAlert className="w-8 h-8" />
            Emergency Vault
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Critical health data securely cached on your device for offline access.
          </p>
        </div>
        {!isOnline && (
          <div className="flex items-center gap-2 bg-red-100 text-red-800 px-3 py-1.5 rounded-full font-medium text-sm animate-pulse border border-red-200 shadow-sm">
            <WifiOff className="w-4 h-4" />
            Offline Mode Active
          </div>
        )}
      </div>

      {!offlineData ? (
        <Card className="border-dashed border-2 bg-muted/10">
          <CardContent className="py-16 text-center flex flex-col items-center justify-center">
            <ShieldAlert className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium text-foreground">
              {syncing ? 'Syncing your vault securely...' : 'No offline data available.'}
            </p>
            {!syncing && (
              <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                Connect to the internet and open this page to sync your critical emergency information.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="text-xs text-muted-foreground flex justify-between items-center bg-muted/40 px-3 py-2 rounded-lg border">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-red-500'}`} />
              Last synced: {new Date(offlineData.lastSync).toLocaleString()}
            </span>
            {isOnline && (
              <button 
                onClick={forceSync} 
                disabled={syncing}
                className="text-primary hover:underline font-medium disabled:opacity-50"
              >
                {syncing ? 'Syncing...' : 'Sync Now'}
              </button>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {offlineData.familyMembers.map((member) => (
              <Card key={member.id} className="border-red-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="bg-gradient-to-br from-red-50 to-white pb-4 border-b border-red-100">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl text-red-950">{member.first_name} {member.last_name}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        DOB: {new Date(member.date_of_birth).toLocaleDateString()}
                      </p>
                    </div>
                    {member.blood_group && member.blood_group !== 'unknown' && (
                      <Badge variant="destructive" className="text-sm flex items-center gap-1.5 py-1 px-2.5 bg-red-600">
                        <Droplet className="w-3.5 h-3.5" />
                        {member.blood_group}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-5 space-y-6">
                  
                  {/* Allergies / Conditions */}
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground/80 uppercase tracking-wide">
                      <HeartPulse className="w-4 h-4 text-red-500" /> Allergies & Conditions
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {member.allergies?.length ? (
                        member.allergies.map((a: any, i) => <Badge key={i} variant="outline" className="border-red-200 bg-red-50 text-red-800">{a.name || 'Unknown'}</Badge>)
                      ) : (
                        <span className="text-sm text-muted-foreground italic px-1">None recorded</span>
                      )}
                    </div>
                  </div>

                  {/* Medications */}
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground/80 uppercase tracking-wide">
                      <Activity className="w-4 h-4 text-emerald-500" /> Active Medications
                    </h3>
                    {member.medications?.length ? (
                      <ul className="text-sm space-y-2 pl-6 list-disc text-muted-foreground">
                        {member.medications.map((med: any) => (
                          <li key={med.id}>
                            <span className="font-medium text-foreground">{med.name}</span> {med.dosage && `- ${med.dosage}`} {med.frequency && `(${med.frequency})`}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-sm text-muted-foreground italic px-1">No active medications</span>
                    )}
                  </div>

                  {/* Emergency Contacts */}
                  <div className="space-y-2.5 pt-2">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground/80 uppercase tracking-wide">
                      <Phone className="w-4 h-4 text-blue-500" /> Emergency Contacts
                    </h3>
                    {member.emergency_contacts && Array.isArray(member.emergency_contacts) && member.emergency_contacts.length > 0 ? (
                      <div className="space-y-2">
                        {member.emergency_contacts.map((contact: any, index: number) => (
                          <div key={index} className="flex justify-between items-center p-2.5 rounded-lg bg-blue-50/50 border border-blue-100 text-sm hover:bg-blue-50 transition-colors">
                            <div>
                              <div className="font-medium text-blue-950">{contact.name || 'Contact'}</div>
                              {contact.relation && <div className="text-xs text-blue-700/70">{contact.relation}</div>}
                            </div>
                            <a href={`tel:${contact.phone}`} className="text-blue-700 font-bold hover:underline bg-white shadow-sm border border-blue-200 px-3 py-1.5 rounded-md flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5" />
                              {contact.phone}
                            </a>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground italic px-1">No emergency contacts listed</span>
                    )}
                  </div>

                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
