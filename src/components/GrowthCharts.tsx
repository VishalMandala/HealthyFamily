'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceArea } from 'recharts';
import { useGrowthStore, PediatricGrowthLog } from '@/lib/store/growth';
import { WHO_BOYS_WEIGHT, WHO_GIRLS_WEIGHT, WHO_BOYS_HEIGHT, WHO_GIRLS_HEIGHT } from '@/lib/constants/pediatric-growth-standards';
import { format, differenceInMonths } from 'date-fns';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';

interface GrowthChartsProps {
  profileId: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth: string;
}

export function GrowthCharts({ profileId, gender, dateOfBirth }: GrowthChartsProps) {
  const { logs, addLog } = useGrowthStore();
  const profileLogs = logs.filter(l => l.profileId === profileId);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [headCircCm, setHeadCircCm] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addLog({
        profileId,
        logDate,
        weightKg: weightKg ? parseFloat(weightKg) : undefined,
        heightCm: heightCm ? parseFloat(heightCm) : undefined,
        headCircCm: headCircCm ? parseFloat(headCircCm) : undefined,
      });
      toast.success('Growth log added successfully!');
      setIsAddOpen(false);
      setWeightKg('');
      setHeightCm('');
      setHeadCircCm('');
    } catch (err: any) {
      toast.error('Failed to add growth log');
    }
  };

  // Compile data for weight chart
  const weightData = useMemo(() => {
    const std = gender === 'female' ? WHO_GIRLS_WEIGHT : WHO_BOYS_WEIGHT;
    
    // Map standard data
    const chartData = std.map(s => {
      // Find if we have a log at approximately this month
      // We can also just plot logs independently, but for standard charts, it's easier to merge
      return {
        month: s.month,
        p3: s.p3,
        p15: s.p15,
        p50: s.p50,
        p85: s.p85,
        p97: s.p97,
        actual: null as number | null
      };
    });

    // Add actual logs
    profileLogs.forEach(log => {
      if (log.weightKg) {
        const ageMonths = differenceInMonths(new Date(log.logDate), new Date(dateOfBirth));
        
        // Find closest month in chart or insert new point
        const existingPoint = chartData.find(d => d.month === ageMonths);
        if (existingPoint) {
          existingPoint.actual = log.weightKg;
        } else {
          // Interpolation logic is complex for standard curves, so we just add the point for 'actual'
          chartData.push({
            month: ageMonths,
            p3: 0, p15: 0, p50: 0, p85: 0, p97: 0, // In reality, we'd interpolate the WHO data here
            actual: log.weightKg
          });
        }
      }
    });

    return chartData.sort((a, b) => a.month - b.month).map(d => ({
      ...d,
      p3: d.p3 || undefined,
      p15: d.p15 || undefined,
      p50: d.p50 || undefined,
      p85: d.p85 || undefined,
      p97: d.p97 || undefined,
    }));
  }, [profileLogs, gender, dateOfBirth]);


  // Compile data for height chart
  const heightData = useMemo(() => {
    const std = gender === 'female' ? WHO_GIRLS_HEIGHT : WHO_BOYS_HEIGHT;
    
    const chartData = std.map(s => ({
      month: s.month,
      p3: s.p3,
      p15: s.p15,
      p50: s.p50,
      p85: s.p85,
      p97: s.p97,
      actual: null as number | null
    }));

    profileLogs.forEach(log => {
      if (log.heightCm) {
        const ageMonths = differenceInMonths(new Date(log.logDate), new Date(dateOfBirth));
        const existingPoint = chartData.find(d => d.month === ageMonths);
        if (existingPoint) {
          existingPoint.actual = log.heightCm;
        } else {
          chartData.push({
            month: ageMonths,
            p3: 0, p15: 0, p50: 0, p85: 0, p97: 0,
            actual: log.heightCm
          });
        }
      }
    });

    return chartData.sort((a, b) => a.month - b.month).map(d => ({
      ...d,
      p3: d.p3 || undefined,
      p15: d.p15 || undefined,
      p50: d.p50 || undefined,
      p85: d.p85 || undefined,
      p97: d.p97 || undefined,
    }));
  }, [profileLogs, gender, dateOfBirth]);


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Growth Charts (WHO Standard)</h2>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger render={<Button size="sm" className="gap-2" />}>
            <Plus className="w-4 h-4" /> Add Measurement
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Growth Measurement</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={logDate} onChange={e => setLogDate(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Weight (kg)</Label>
                <Input type="number" step="0.01" value={weightKg} onChange={e => setWeightKg(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Height (cm)</Label>
                <Input type="number" step="0.1" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Head Circumference (cm)</Label>
                <Input type="number" step="0.1" value={headCircCm} onChange={e => setHeadCircCm(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Save Measurement</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Weight Chart */}
        <Card className="card-healthcare">
          <CardHeader>
            <CardTitle className="text-base">Weight-for-Age</CardTitle>
            <CardDescription>Percentiles (3rd to 97th)</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" label={{ value: 'Age (months)', position: 'insideBottomRight', offset: -10 }} />
                <YAxis label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="p97" stroke="#e2e8f0" strokeDasharray="3 3" dot={false} name="97th" />
                <Line type="monotone" dataKey="p85" stroke="#cbd5e1" strokeDasharray="3 3" dot={false} name="85th" />
                <Line type="monotone" dataKey="p50" stroke="#10b981" strokeWidth={2} dot={false} name="50th (Median)" />
                <Line type="monotone" dataKey="p15" stroke="#cbd5e1" strokeDasharray="3 3" dot={false} name="15th" />
                <Line type="monotone" dataKey="p3" stroke="#e2e8f0" strokeDasharray="3 3" dot={false} name="3rd" />
                <Line type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} name="Actual Weight" connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Height Chart */}
        <Card className="card-healthcare">
          <CardHeader>
            <CardTitle className="text-base">Length/Height-for-Age</CardTitle>
            <CardDescription>Percentiles (3rd to 97th)</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={heightData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" label={{ value: 'Age (months)', position: 'insideBottomRight', offset: -10 }} />
                <YAxis domain={['dataMin - 5', 'dataMax + 5']} label={{ value: 'Height (cm)', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="p97" stroke="#e2e8f0" strokeDasharray="3 3" dot={false} name="97th" />
                <Line type="monotone" dataKey="p85" stroke="#cbd5e1" strokeDasharray="3 3" dot={false} name="85th" />
                <Line type="monotone" dataKey="p50" stroke="#10b981" strokeWidth={2} dot={false} name="50th (Median)" />
                <Line type="monotone" dataKey="p15" stroke="#cbd5e1" strokeDasharray="3 3" dot={false} name="15th" />
                <Line type="monotone" dataKey="p3" stroke="#e2e8f0" strokeDasharray="3 3" dot={false} name="3rd" />
                <Line type="monotone" dataKey="actual" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} name="Actual Height" connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      
      {/* Log History */}
      <Card className="card-healthcare">
        <CardHeader>
          <CardTitle className="text-base">Measurement History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {profileLogs.map(log => (
              <div key={log.id} className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium">{format(new Date(log.logDate), 'MMM d, yyyy')}</p>
                  <p className="text-sm text-muted-foreground">
                    Age: {differenceInMonths(new Date(log.logDate), new Date(dateOfBirth))} months
                  </p>
                </div>
                <div className="text-right">
                  {log.weightKg && <p className="text-sm"><span className="text-muted-foreground">Weight:</span> {log.weightKg} kg</p>}
                  {log.heightCm && <p className="text-sm"><span className="text-muted-foreground">Height:</span> {log.heightCm} cm</p>}
                  {log.headCircCm && <p className="text-sm"><span className="text-muted-foreground">Head:</span> {log.headCircCm} cm</p>}
                </div>
              </div>
            ))}
            {profileLogs.length === 0 && (
              <p className="text-center text-muted-foreground py-4">No measurements logged yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
