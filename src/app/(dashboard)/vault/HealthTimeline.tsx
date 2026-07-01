'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceArea } from 'recharts';
import { format } from 'date-fns';
import { Activity, AlertCircle } from 'lucide-react';

interface Observation {
  id: string;
  code_text: string;
  code_loinc: string;
  value_quantity: number;
  unit_ucum: string;
  unit_original?: string;
  interpretation: string;
  reference_range_low: number;
  reference_range_high: number;
  issued: string;
}

export default function HealthTimeline({ profileId }: { profileId: string }) {
  const [observations, setObservations] = useState<Observation[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function fetchObs() {
      if (!profileId) return;
      setLoading(true);
      const { data, error } = await supabase
        .from('fhir_observation')
        .select('*')
        .eq('profile_id', profileId)
        .order('issued', { ascending: true });
        
      if (data) setObservations(data);
      setLoading(false);
    }
    fetchObs();
  }, [profileId]);

  if (loading) {
    return (
      <Card className="border bg-card shadow-sm animate-pulse mb-8">
        <CardContent className="h-[200px] flex items-center justify-center text-muted-foreground">
          Loading health timeline...
        </CardContent>
      </Card>
    );
  }

  if (observations.length === 0) {
    return null;
  }

  // Group by LOINC + Unit to prevent mixing mismatched units
  const grouped = observations.reduce((acc, obs) => {
    const baseKey = obs.code_loinc || obs.code_text;
    const unitKey = obs.unit_ucum || obs.unit_original || 'nounit';
    const key = `${baseKey}_${unitKey}`; // Must-fix 4: Split by unit to prevent dangerous mixed charting
    if (!acc[key]) acc[key] = [];
    acc[key].push(obs);
    return acc;
  }, {} as Record<string, Observation[]>);

  // Find trending analytes (ones with numeric values)
  const trending = Object.values(grouped).filter(group => group.length > 0 && group.some(o => o.value_quantity !== null));

  if (trending.length === 0) {
    return (
      <div className="space-y-4 mb-10 mt-2">
        <div className="flex items-center gap-2 mb-2">
          <Activity className="w-5 h-5 text-[#2563EB]" />
          <h3 className="text-lg font-bold tracking-tight text-foreground">Visual Health Timelines</h3>
        </div>
        <Card className="border border-dashed bg-card shadow-sm">
          <CardContent className="h-[200px] flex flex-col items-center justify-center text-muted-foreground">
            <Activity className="w-8 h-8 text-muted-foreground/30 mb-2" />
            <p className="text-sm font-medium">No numerical trending data available yet.</p>
            <p className="text-xs">Upload more lab reports to see your health trends.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 mb-10 mt-2">
      <div className="flex items-center gap-2 mb-2">
        <Activity className="w-5 h-5 text-[#2563EB]" />
        <h3 className="text-lg font-bold tracking-tight text-foreground">Visual Health Timelines</h3>
      </div>
      
      <div className="grid lg:grid-cols-2 gap-6">
        {trending.map((group, idx) => {
          const testName = group[0].code_text;
          const unit = group[0].unit_ucum || group[0].unit_original || '';
          const refLow = group[0].reference_range_low;
          const refHigh = group[0].reference_range_high;
          
          const chartData = group.map(g => ({
            date: format(new Date(g.issued), 'MMM d, yy'),
            timestamp: new Date(g.issued).getTime(),
            value: g.value_quantity,
            interpretation: g.interpretation
          }));

          const hasCritical = group.some(g => g.interpretation === 'HH' || g.interpretation === 'LL');

          return (
            <Card key={idx} className="border border-border/50 shadow-sm overflow-hidden bg-card hover:border-[#2563EB]/30 transition-colors">
              <CardHeader className="bg-muted/10 pb-3 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold text-foreground">{testName}</CardTitle>
                    {unit && <CardDescription className="text-xs mt-0.5 font-medium">Unit: {unit}</CardDescription>}
                  </div>
                  {hasCritical && (
                    <Badge className="bg-red-50 text-red-600 border-red-200 text-[10px] gap-1 shadow-sm px-2">
                      <AlertCircle className="w-3 h-3" /> Critical Found
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-6">
                <div className="h-[180px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.5} />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fill: '#6B7280', fontWeight: 500 }} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fill: '#6B7280', fontWeight: 500 }} 
                        domain={['auto', 'auto']}
                      />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', padding: '8px 12px' }}
                        labelStyle={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '12px' }}
                        itemStyle={{ fontSize: '13px', fontWeight: 600, color: '#2563EB' }}
                      />
                      {refLow !== undefined && refLow !== null && refHigh !== undefined && refHigh !== null && (
                        <ReferenceArea y1={refLow} y2={refHigh} fill="#10B981" fillOpacity={0.08} />
                      )}
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#2563EB" 
                        strokeWidth={3}
                        dot={(props: any) => {
                           const { cx, cy, payload } = props;
                           const isCritical = payload.interpretation === 'HH' || payload.interpretation === 'LL';
                           const isAbnormal = payload.interpretation === 'H' || payload.interpretation === 'L';
                           
                           let fill = '#fff';
                           let stroke = '#2563EB';
                           if (isCritical) {
                             fill = '#EF4444';
                             stroke = '#EF4444';
                           } else if (isAbnormal) {
                             fill = '#F59E0B';
                             stroke = '#F59E0B';
                           }
                           
                           return (
                             <circle cx={cx} cy={cy} r={4} fill={fill} stroke={stroke} strokeWidth={2} key={payload.timestamp} />
                           )
                        }}
                        activeDot={{ r: 6, strokeWidth: 0, fill: '#1E40AF' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
