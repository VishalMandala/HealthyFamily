'use client';

import React, { useEffect, useState } from 'react';
import { getPlatformBroadcasts, createPlatformBroadcast, deletePlatformBroadcast } from '@/app/actions/admin-broadcasts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Megaphone, Search, Send, Trash2, Loader2, Clock, Globe } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminBroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Composer state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('system');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getPlatformBroadcasts();
      setBroadcasts(data || []);
    } catch (error) {
      toast.error('Failed to load broadcasts');
    } finally {
      setLoading(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error('Title and message are required');
      return;
    }
    
    if (!confirm('This will send a notification to ALL users on the platform instantly. Are you absolutely sure?')) {
      return;
    }

    setIsSending(true);
    try {
      await createPlatformBroadcast({ title, message, type });
      toast.success('Broadcast sent to all users!');
      setTitle('');
      setMessage('');
      setType('system');
      loadData();
    } catch (error) {
      toast.error('Failed to send broadcast');
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this broadcast history? (This will remove it from user notifications)')) return;
    try {
      await deletePlatformBroadcast(id);
      toast.success('Broadcast deleted');
      loadData();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Platform Broadcasts</h1>
        <p className="text-muted-foreground mt-1">Send instant push notifications and alerts to all registered families.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Composer Column */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-primary/20 shadow-md">
            <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
              <div className="flex items-center gap-2 font-semibold text-primary">
                <Send className="w-4 h-4" /> Compose Broadcast
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <form onSubmit={handleSendBroadcast} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</label>
                  <select 
                    className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    value={type} 
                    onChange={e => setType(e.target.value)}
                  >
                    <option value="system">System Update</option>
                    <option value="alert">Critical Alert</option>
                    <option value="announcement">Announcement</option>
                    <option value="health">Health Campaign</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Title</label>
                  <Input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Scheduled Maintenance" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Message</label>
                  <textarea 
                    required 
                    rows={4}
                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    value={message} 
                    onChange={e => setMessage(e.target.value)} 
                    placeholder="Enter the broadcast message..." 
                  />
                </div>
                <Button type="submit" className="w-full gap-2 font-bold" size="lg" disabled={isSending}>
                  {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Megaphone className="w-5 h-5" />}
                  {isSending ? 'Sending...' : 'Broadcast Now'}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 text-sm text-blue-600 dark:text-blue-400">
            <strong>Note:</strong> Sending a broadcast triggers an immediate realtime push to the notification bell of all users currently online.
          </div>
        </div>

        {/* History Column */}
        <div className="lg:col-span-2">
          <Card className="h-full min-h-[500px]">
            <CardHeader className="pb-3 border-b border-border/50 flex flex-row items-center justify-between">
              <div className="font-semibold flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" /> Broadcast History
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : broadcasts.length > 0 ? (
                <div className="divide-y divide-border/50">
                  {broadcasts.map((broadcast) => (
                    <div key={broadcast.id} className="flex items-start gap-4 p-4 hover:bg-muted/30 transition-colors group">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-1
                        ${broadcast.type === 'alert' ? 'bg-red-500/10 text-red-500' : 
                          broadcast.type === 'system' ? 'bg-blue-500/10 text-blue-500' : 
                          'bg-green-500/10 text-green-500'}`}>
                        <Megaphone className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-foreground truncate">{broadcast.title}</h3>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1 flex-shrink-0">
                            <Clock className="w-3 h-3" />
                            {new Date(broadcast.timestamp).toLocaleDateString()} {new Date(broadcast.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 pr-8">{broadcast.message}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wider bg-background">
                            {broadcast.type}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-600 border-none">
                            Delivered to All
                          </Badge>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                        onClick={() => handleDelete(broadcast.id)}
                        title="Delete Broadcast"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center text-muted-foreground">
                  <Megaphone className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>No broadcasts sent yet.</p>
                  <p className="text-sm mt-1">Use the composer to send your first platform-wide message.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
