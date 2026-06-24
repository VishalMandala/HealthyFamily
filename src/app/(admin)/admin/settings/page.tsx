import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Settings } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Platform Settings</h1>
        <p className="text-muted-foreground mt-1">Configure global application settings.</p>
      </div>

      <Card className="border-dashed">
        <CardContent className="py-16 text-center">
          <Settings className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-foreground">Coming Soon</h3>
          <p className="text-muted-foreground mt-2">
            The Platform Settings interface is currently under development.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
