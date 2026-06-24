'use client';

import React, { useEffect, useState } from 'react';
import { getSystemLogs, getSystemHealth, clearOldLogs } from '@/app/actions/admin-logs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Terminal, Database, ShieldAlert, Bot, Activity, Trash2, RefreshCw, Server, Info, AlertTriangle, XCircle, Box } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setRefreshing(true);
    try {
      const [logsData, healthData] = await Promise.all([
        getSystemLogs(),
        getSystemHealth()
      ]);
      setLogs(logsData || []);
      setHealth(healthData);
    } catch (error) {
      toast.error('Failed to load system logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleClearLogs = async () => {
    if (!confirm('Clear all logs older than 30 days?')) return;
    
    try {
      await clearOldLogs();
      toast.success('Old logs cleared successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to clear logs');
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'info': return <Info className="w-4 h-4 text-blue-400" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-400" />;
      case 'critical': return <ShieldAlert className="w-4 h-4 text-red-600" />;
      default: return <Terminal className="w-4 h-4 text-gray-400" />;
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'info': return 'text-blue-400';
      case 'warning': return 'text-amber-400';
      case 'error': return 'text-red-400 font-bold';
      case 'critical': return 'text-red-600 bg-red-950/50 px-1 font-bold';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">System Health & Logs</h1>
          <p className="text-muted-foreground mt-1">Monitor API errors, AI integration status, and general platform health.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData} disabled={refreshing}>
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" className="text-red-500 hover:text-red-600" onClick={handleClearLogs}>
            <Trash2 className="w-4 h-4 mr-2" />
            Clear Old
          </Button>
        </div>
      </div>

      {/* Health Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-card to-card/50">
          <CardContent className="p-4 flex items-center gap-4">
            <div className={`p-3 rounded-full ${health?.status === 'Healthy' ? 'bg-green-100 text-green-600 dark:bg-green-900/30' : 'bg-red-100 text-red-600 dark:bg-red-900/30'}`}>
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">System Status</p>
              <h3 className="text-xl font-bold">{health?.status || 'Unknown'}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-card to-card/50">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Database</p>
              <h3 className="text-xl font-bold">{health?.database || 'Checking...'}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-card to-card/50">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600 dark:bg-purple-900/30">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">AI Services</p>
              <h3 className="text-xl font-bold">Operational</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-card to-card/50">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-orange-100 text-orange-600 dark:bg-orange-900/30">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Errors (24h)</p>
              <h3 className="text-xl font-bold">{health?.errorCount24h !== undefined ? health.errorCount24h : '-'}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Terminal Interface */}
      <Card className="border-border shadow-md bg-[#0D1117] text-gray-300 overflow-hidden">
        <CardHeader className="bg-[#161B22] border-b border-[#30363D] py-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-gray-400" />
            <CardTitle className="text-sm font-mono text-gray-200">System Event Log</CardTitle>
          </div>
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#FF5F56]"></div>
            <div className="w-3 h-3 rounded-full bg-[#FFBD2E]"></div>
            <div className="w-3 h-3 rounded-full bg-[#27C93F]"></div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-[500px] overflow-y-auto p-4 font-mono text-xs sm:text-sm space-y-1">
            {loading ? (
              <div className="text-gray-500 animate-pulse">Loading system logs...</div>
            ) : logs.length > 0 ? (
              logs.map((log) => (
                <div key={log.id} className="flex flex-col sm:flex-row gap-2 py-1 border-b border-[#30363D]/30 hover:bg-[#161B22] transition-colors group">
                  <div className="flex sm:w-48 shrink-0 gap-2 items-center text-gray-500">
                    {getLevelIcon(log.level)}
                    <span>{new Date(log.created_at).toISOString().replace('T', ' ').slice(0, 19)}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#58A6FF] shrink-0">[{log.service}]</span>
                    <span className={`${getLevelColor(log.level)}`}>{log.message}</span>
                  </div>
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <div className="hidden group-hover:block ml-auto text-gray-500 bg-[#21262D] px-2 py-0.5 rounded text-xs whitespace-nowrap">
                      {JSON.stringify(log.metadata)}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-gray-500 flex flex-col items-center justify-center h-full">
                <Box className="w-8 h-8 mb-2 opacity-50" />
                <p>No system logs found.</p>
                <p className="text-xs opacity-50 mt-1">Logs will appear here when background services run.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
