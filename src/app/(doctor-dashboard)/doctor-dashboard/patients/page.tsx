'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, UserCheck, XCircle, CheckCircle2, Search, Activity, CalendarDays, Link } from 'lucide-react';

export default function DoctorPatientsPage() {
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const supabase = createClient();

  useEffect(() => {
    fetchConnections();
  }, []);

  const fetchConnections = async () => {
    setLoading(true);
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;

    // We need to fetch family_doctors, and join families, then join patient_profiles
    // However, Supabase auto-joins only one level deep easily unless explicitly structured.
    // So we fetch family_doctors with family, then fetch profiles separately or via nested.
    
    const { data: doctorData } = await supabase.from('doctors').select('id').eq('auth_user_id', authData.user.id).single();
    if (!doctorData) return;

    const { data: fdData } = await supabase
      .from('family_doctors')
      .select(`
        id, status, created_at, family_id,
        families ( id, name )
      `)
      .eq('doctor_id', doctorData.id)
      .order('created_at', { ascending: false });

    if (fdData) {
      // Also fetch patient profiles for these families
      const familyIds = fdData.map(fd => fd.family_id);
      if (familyIds.length > 0) {
        const { data: profiles } = await supabase
          .from('patient_profiles')
          .select('*')
          .in('family_id', familyIds);
          
        const enriched = fdData.map(fd => ({
          ...fd,
          patients: profiles?.filter(p => p.family_id === fd.family_id) || []
        }));
        setConnections(enriched);
      } else {
        setConnections(fdData);
      }
    }
    setLoading(false);
  };

  const handleUpdateStatus = async (connectionId: string, newStatus: 'active' | 'inactive') => {
    await supabase.from('family_doctors').update({ status: newStatus }).eq('id', connectionId);
    fetchConnections();
  };

  const pendingRequests = connections.filter(c => c.status === 'pending');
  const activePatients = connections.filter(c => c.status === 'active');

  const filteredActive = activePatients.filter(c => 
    !searchQuery || 
    c.families?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.patients.some((p: any) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-10 animate-fade-in pb-12">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground text-gradient-primary">Patient Management</h2>
        <p className="text-muted-foreground mt-2 text-lg">Manage connection requests and view your patient roster.</p>
      </div>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700 text-sm">{pendingRequests.length}</span>
            Pending Requests
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingRequests.map(req => (
              <Card key={req.id} className="card-healthcare border-amber-200/50 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/20">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-lg">{req.families?.name} Family</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        {req.patients.length} patient profile{req.patients.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="p-2 bg-amber-100 dark:bg-amber-900 rounded-full">
                      <UserCheck className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                  </div>
                  
                  <div className="flex gap-3 mt-6">
                    <Button 
                      className="flex-1 bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm"
                      onClick={() => handleUpdateStatus(req.id, 'active')}
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" /> Accept
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => handleUpdateStatus(req.id, 'inactive')}
                    >
                      <XCircle className="w-4 h-4 mr-2" /> Decline
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Active Patients Roster */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h3 className="text-xl font-semibold">My Patients</h3>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search patients or families..."
              className="pl-9 bg-card shadow-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1,2,3].map(i => <div key={i} className="h-40 bg-muted/50 rounded-2xl border border-border/50" />)}
          </div>
        ) : filteredActive.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredActive.map(conn => (
              <Card key={conn.id} className="card-healthcare group">
                <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="w-4 h-4 text-primary" />
                      {conn.families?.name} Family
                    </CardTitle>
                    <span className="text-xs font-medium px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full">Active</span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-border/40">
                    {conn.patients.map((patient: any) => (
                      <div key={patient.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                        <div>
                          <p className="font-medium text-foreground">{patient.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{patient.age} years old · {patient.gender}</p>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon-sm" className="h-8 w-8 text-primary" title="View Health Activity">
                            <Activity className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" className="h-8 w-8" title="Book Appointment">
                            <CalendarDays className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {conn.patients.length === 0 && (
                      <div className="p-4 text-sm text-muted-foreground text-center">
                        No profiles added to this family yet.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="card-healthcare border-dashed">
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground">No active patients</h3>
              <p className="text-muted-foreground mt-1">
                {searchQuery ? 'No patients match your search.' : 'When patients connect with you, they will appear here.'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
