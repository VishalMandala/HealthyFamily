'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Settings, Save, Loader2, ServerCrash, Bot, Users, Mail, Activity } from 'lucide-react';
import { toast } from 'sonner';
import { getPlatformSettings, updatePlatformSetting } from '@/app/actions/admin-settings';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await getPlatformSettings();
      setSettings(data);
    } catch (error) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (key: string, currentValue: any) => {
    setSaving(key);
    try {
      const newValue = currentValue === 'true' || currentValue === true ? 'false' : 'true';
      await updatePlatformSetting(key, newValue);
      setSettings(prev => ({ ...prev, [key]: newValue }));
      toast.success('Setting updated successfully');
    } catch (error) {
      toast.error('Failed to update setting');
    } finally {
      setSaving(null);
    }
  };

  const handleUpdate = async (key: string, value: string) => {
    setSaving(key);
    try {
      await updatePlatformSetting(key, value);
      toast.success('Setting updated successfully');
    } catch (error) {
      toast.error('Failed to update setting');
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Platform Settings</h1>
        <p className="text-muted-foreground mt-1">Configure global application settings.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* System Toggles */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ServerCrash className="w-5 h-5 text-red-500" />
              System State
            </CardTitle>
            <CardDescription>Global availability controls.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between border border-border/50 p-4 rounded-lg">
              <div>
                <p className="font-medium text-foreground">Maintenance Mode</p>
                <p className="text-sm text-muted-foreground">Blocks all non-admin users from accessing the app.</p>
              </div>
              <Button 
                variant={(settings.maintenance_mode === 'true' || settings.maintenance_mode === true) ? 'destructive' : 'outline'}
                onClick={() => handleToggle('maintenance_mode', settings.maintenance_mode)}
                disabled={saving === 'maintenance_mode'}
              >
                {saving === 'maintenance_mode' ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                 (settings.maintenance_mode === 'true' || settings.maintenance_mode === true) ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Feature Toggles */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-500" />
              Features
            </CardTitle>
            <CardDescription>Toggle specific platform features.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between border border-border/50 p-4 rounded-lg">
              <div>
                <p className="font-medium text-foreground">AI Services</p>
                <p className="text-sm text-muted-foreground">Allow users to use AI chat and parsing.</p>
              </div>
              <Button 
                variant={(settings.ai_features_enabled === 'true' || settings.ai_features_enabled === true) ? 'default' : 'outline'}
                className={(settings.ai_features_enabled === 'true' || settings.ai_features_enabled === true) ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : ''}
                onClick={() => handleToggle('ai_features_enabled', settings.ai_features_enabled)}
                disabled={saving === 'ai_features_enabled'}
              >
                {saving === 'ai_features_enabled' ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                 (settings.ai_features_enabled === 'true' || settings.ai_features_enabled === true) ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Configuration Values */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-gray-500" />
              Configuration Parameters
            </CardTitle>
            <CardDescription>Update global parameters and limits.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  Max Family Size
                </label>
                <div className="flex gap-2">
                  <Input 
                    type="number" 
                    value={settings.max_family_size || '5'} 
                    onChange={e => setSettings(prev => ({...prev, max_family_size: e.target.value}))} 
                  />
                  <Button 
                    variant="secondary"
                    onClick={() => handleUpdate('max_family_size', settings.max_family_size)}
                    disabled={saving === 'max_family_size'}
                  >
                    {saving === 'max_family_size' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  Support Email
                </label>
                <div className="flex gap-2">
                  <Input 
                    type="email" 
                    value={settings.support_email?.replace(/"/g, '') || ''} 
                    onChange={e => setSettings(prev => ({...prev, support_email: e.target.value}))} 
                  />
                  <Button 
                    variant="secondary"
                    onClick={() => handleUpdate('support_email', `"${settings.support_email?.replace(/"/g, '')}"`)}
                    disabled={saving === 'support_email'}
                  >
                    {saving === 'support_email' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Integrations */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              Wearables & API Integrations
            </CardTitle>
            <CardDescription>Configure external API credentials for health data sync.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Terra API Dev ID</label>
                <div className="flex gap-2">
                  <Input 
                    type="password" 
                    placeholder="Enter DEV ID"
                    value={settings.terra_dev_id?.replace(/"/g, '') || ''} 
                    onChange={e => setSettings(prev => ({...prev, terra_dev_id: e.target.value}))} 
                  />
                  <Button 
                    variant="secondary"
                    onClick={() => handleUpdate('terra_dev_id', `"${settings.terra_dev_id?.replace(/"/g, '')}"`)}
                    disabled={saving === 'terra_dev_id'}
                  >
                    {saving === 'terra_dev_id' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Terra API Key</label>
                <div className="flex gap-2">
                  <Input 
                    type="password" 
                    placeholder="Enter API Key"
                    value={settings.terra_api_key?.replace(/"/g, '') || ''} 
                    onChange={e => setSettings(prev => ({...prev, terra_api_key: e.target.value}))} 
                  />
                  <Button 
                    variant="secondary"
                    onClick={() => handleUpdate('terra_api_key', `"${settings.terra_api_key?.replace(/"/g, '')}"`)}
                    disabled={saving === 'terra_api_key'}
                  >
                    {saving === 'terra_api_key' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">Note: If API Keys are omitted, the application will fallback to an interactive mock connection flow for wearables.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
