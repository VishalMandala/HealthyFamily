import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, Watch, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface DeviceCardProps {
  provider: string;
  name: string;
  status: 'active' | 'disconnected' | 'expired';
  lastSyncedAt?: string;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function DeviceCard({ provider, name, status, lastSyncedAt, onConnect, onDisconnect }: DeviceCardProps) {
  const isActive = status === 'active';

  return (
    <Card className="border bg-card overflow-hidden">
      <CardContent className="p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
            {/* Fallback icon if we don't have the provider logo */}
            <Watch className="w-6 h-6 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-foreground">{name}</h4>
            {isActive ? (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200 text-[10px] px-1.5 py-0 h-4">
                  Connected
                </Badge>
                {lastSyncedAt && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" />
                    Synced {formatDistanceToNow(new Date(lastSyncedAt), { addSuffix: true })}
                  </span>
                )}
              </div>
            ) : (
              <Badge variant="outline" className="text-muted-foreground text-[10px] px-1.5 py-0 h-4">
                Not connected
              </Badge>
            )}
          </div>
        </div>
        
        <div>
          {isActive ? (
            <Button variant="outline" size="sm" onClick={onDisconnect} className="text-xs h-8">
              Disconnect
            </Button>
          ) : (
            <Button size="sm" onClick={onConnect} className="text-xs h-8">
              Connect
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
