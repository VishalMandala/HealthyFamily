'use client';

import React, { useState } from 'react';
import { Settings, Bell, Moon, Shield, HelpCircle, Users, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import FamilySettings from './family';
import { AbhaConnectCard } from '@/components/abha/AbhaConnectCard';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Globe } from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'preferences' | 'family'>('family');
  const { isSupported, isSubscribed, subscribeToPush, loading: pushLoading } = usePushNotifications();

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your account preferences and family members.</p>
        </div>
      </div>

      <div className="flex space-x-1 p-1 bg-muted rounded-xl w-full max-w-sm">
        <button
          onClick={() => setActiveTab('family')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all",
            activeTab === 'family' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Users className="w-4 h-4" />
          Family Management
        </button>
        <button
          onClick={() => setActiveTab('preferences')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all",
            activeTab === 'preferences' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Settings className="w-4 h-4" />
          Preferences
        </button>
        <button
          onClick={() => window.location.href = '/fitness/devices'}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all text-muted-foreground hover:text-foreground"
          )}
        >
          <Activity className="w-4 h-4" />
          Apps
        </button>
      </div>

      {activeTab === 'family' && (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <FamilySettings />
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Push Notifications</p>
                    <p className="text-xs text-muted-foreground">Receive medicine and appointment reminders</p>
                  </div>
                </div>
                <Switch 
                  checked={isSubscribed} 
                  disabled={pushLoading || !isSupported}
                  onCheckedChange={(checked) => {
                    if (checked && !isSubscribed) {
                      subscribeToPush();
                    }
                  }} 
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Moon className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Dark Mode</p>
                    <p className="text-xs text-muted-foreground">Follow system preference</p>
                  </div>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Language</p>
                    <p className="text-xs text-muted-foreground">Select your preferred app language</p>
                  </div>
                </div>
                <LanguageSwitcher />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Data Privacy</p>
                    <p className="text-xs text-muted-foreground">All data stored locally on your device</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <AbhaConnectCard />

          <Card className="card-healthcare">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">About</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Version</span>
                  <span className="font-medium text-foreground">1.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Platform</span>
                  <span className="font-medium text-foreground">HealthyFamily</span>
                </div>
              </div>
              <Separator className="my-4" />
              <p className="text-xs text-muted-foreground">
                HealthyFamily is not a medical device. It does not diagnose, treat, or prevent any disease.
                Always consult your healthcare provider for medical advice.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
