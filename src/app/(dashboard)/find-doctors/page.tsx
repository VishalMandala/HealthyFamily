'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Star, UserPlus, CheckCircle2, Clock, Building2 } from 'lucide-react';
import { useFamilyStore } from '@/lib/store';

export default function FindDoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { family } = useFamilyStore();
  const supabase = createClient();

  useEffect(() => {
    fetchDoctorsAndConnections();
  }, [family]);

  const fetchDoctorsAndConnections = async () => {
    if (!family) return;
    setLoading(true);

    // Fetch doctors with their primary hospitals
    const { data: allDoctors } = await supabase
      .from('doctors')
      .select('*, doctor_hospitals(is_primary, hospitals(*))')
      .order('name');
      
    // Fetch family's existing connections
    const { data: existingConnections } = await supabase
      .from('family_doctors')
      .select('*')
      .eq('family_id', family.id);

    if (allDoctors) {
      setDoctors(allDoctors);
    }
    if (existingConnections) {
      setConnections(existingConnections);
    }
    setLoading(false);
  };

  const handleConnect = async (doctorId: string) => {
    if (!family) return;
    
    // Check if a connection already exists to prevent duplicates
    if (connections.some(c => c.doctor_id === doctorId)) return;

    // Optimistically update UI
    setConnections(prev => [...prev, { doctor_id: doctorId, status: 'pending' }]);

    await supabase.from('family_doctors').insert({
      family_id: family.id,
      doctor_id: doctorId,
      status: 'pending'
    });

    fetchDoctorsAndConnections(); // Refresh
  };

  const filteredDoctors = doctors.filter(d => 
    !searchQuery || 
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.specialization?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.city?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getConnectionStatus = (doctorId: string) => {
    const conn = connections.find(c => c.doctor_id === doctorId);
    return conn ? conn.status : null; // 'pending', 'active', or null
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground text-gradient-primary">Find a Specialist</h2>
        <p className="text-muted-foreground mt-2 text-lg">Connect with top-rated pediatricians, obstetricians, and general practitioners.</p>
      </div>

      <div className="relative max-w-xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          placeholder="Search by name, specialty, or city..."
          className="pl-12 h-14 rounded-2xl bg-card shadow-healthcare-sm border-border/50 text-base focus-visible:ring-primary/50"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1,2,3].map(i => (
            <div key={i} className="h-48 bg-muted/50 rounded-2xl border border-border/50" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map(doctor => {
            const status = getConnectionStatus(doctor.id);
            const primaryHospital = doctor.doctor_hospitals?.find((dh: any) => dh.is_primary)?.hospitals || doctor.doctor_hospitals?.[0]?.hospitals;

            return (
              <Card key={doctor.id} className="card-healthcare group flex flex-col">
                <CardContent className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-primary flex items-center justify-center text-white font-bold text-xl shadow-glow-blue shrink-0">
                      {doctor.name.charAt(0)}
                    </div>
                    {doctor.rating > 0 && (
                      <div className="flex items-center gap-1 bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 px-2.5 py-1 rounded-full text-xs font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {doctor.rating}
                      </div>
                    )}
                  </div>
                  
                  <h3 className="text-lg font-semibold text-foreground">{doctor.name}</h3>
                  <p className="text-primary font-medium text-sm mt-1">{doctor.specialization || 'General Practitioner'}</p>
                  
                  {primaryHospital && (
                    <div className="flex items-start gap-2 mt-4 text-sm text-muted-foreground bg-muted/30 p-3 rounded-xl border border-border/50">
                      <Building2 className="w-4 h-4 mt-0.5 shrink-0 text-primary/70" />
                      <div>
                        <p className="font-medium text-foreground">{primaryHospital.name}</p>
                        <p className="text-xs">{primaryHospital.city}, {primaryHospital.state}</p>
                      </div>
                    </div>
                  )}

                  <div className="mt-auto pt-6">
                    {status === 'active' ? (
                      <Button variant="secondary" className="w-full gap-2 cursor-default bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E]/20 hover:text-[#22C55E] border-none shadow-none">
                        <CheckCircle2 className="w-4 h-4" /> Connected
                      </Button>
                    ) : status === 'pending' ? (
                      <Button variant="outline" className="w-full gap-2 cursor-default bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900 shadow-none hover:bg-amber-50 dark:hover:bg-amber-950">
                        <Clock className="w-4 h-4" /> Request Pending
                      </Button>
                    ) : (
                      <Button className="w-full gap-2" onClick={() => handleConnect(doctor.id)}>
                        <UserPlus className="w-4 h-4" /> Connect with Doctor
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filteredDoctors.length === 0 && (
            <div className="col-span-full py-16 text-center">
              <div className="w-20 h-20 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-10 h-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-medium text-foreground">No doctors found</h3>
              <p className="text-muted-foreground mt-2">Try adjusting your search filters to find what you're looking for.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
