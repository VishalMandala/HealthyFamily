'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, MapPin, Plus, Loader2, Link as LinkIcon, Star } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [doctorHospitals, setDoctorHospitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [adding, setAdding] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    phone_number: ''
  });

  const supabase = createClient();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;

    // Fetch all hospitals
    const { data: allHospitals } = await supabase.from('hospitals').select('*').order('name');
    if (allHospitals) setHospitals(allHospitals);

    // Fetch doctor's linked hospitals
    const { data: linked } = await supabase
      .from('doctor_hospitals')
      .select('*, hospitals(*)')
      .eq('doctor_id', authData.user.id);
      
    if (linked) setDoctorHospitals(linked);
    
    setLoading(false);
  };

  const handleLinkHospital = async (hospitalId: string) => {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;

    const { error } = await supabase.from('doctor_hospitals').insert({
      doctor_id: authData.user.id,
      hospital_id: hospitalId,
      is_primary: doctorHospitals.length === 0 // Make primary if it's the first one
    });

    if (!error) {
      fetchData();
    }
  };

  const handleCreateHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;

    // 1. Create hospital
    const { data: newHospital, error: hospitalError } = await supabase
      .from('hospitals')
      .insert({
        name: formData.name,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        zip_code: formData.zip_code,
        phone_number: formData.phone_number
      })
      .select()
      .single();

    if (!hospitalError && newHospital) {
      // 2. Link it
      await supabase.from('doctor_hospitals').insert({
        doctor_id: authData.user.id,
        hospital_id: newHospital.id,
        is_primary: doctorHospitals.length === 0
      });
      
      setShowAddDialog(false);
      setFormData({ name: '', address: '', city: '', state: '', zip_code: '', phone_number: '' });
      fetchData();
    }
    setAdding(false);
  };

  const handleSetPrimary = async (linkId: string) => {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;

    // Reset all to false
    await supabase.from('doctor_hospitals')
      .update({ is_primary: false })
      .eq('doctor_id', authData.user.id);
      
    // Set new primary
    await supabase.from('doctor_hospitals')
      .update({ is_primary: true })
      .eq('id', linkId);

    fetchData();
  };

  const handleRemoveLink = async (linkId: string) => {
    await supabase.from('doctor_hospitals').delete().eq('id', linkId);
    fetchData();
  };

  const linkedHospitalIds = doctorHospitals.map(dh => dh.hospital_id);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Hospitals & Clinics</h2>
        <p className="text-muted-foreground mt-1">Manage the facilities where you practice.</p>
      </div>

      {/* Linked Hospitals Section */}
      <Card className="card-healthcare">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#2563EB]" />
              My Facilities
            </CardTitle>
            
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 gap-2">
                <Plus className="w-4 h-4" /> Add New Facility
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add a New Facility</DialogTitle>
                  <DialogDescription>
                    Enter the details of the hospital or clinic to add it to the directory.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateHospital} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Facility Name</Label>
                    <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. City General Hospital" />
                  </div>
                  <div className="space-y-2">
                    <Label>Street Address</Label>
                    <Input required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="123 Health Ave" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>City</Label>
                      <Input required value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label>State</Label>
                      <Input required value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Zip Code</Label>
                      <Input required value={formData.zip_code} onChange={e => setFormData({...formData, zip_code: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <Input value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} />
                    </div>
                  </div>
                  <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                    <Button type="submit" disabled={adding}>
                      {adding ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Create & Link
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {doctorHospitals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-xl border border-dashed">
              You haven't linked any facilities to your profile yet.
            </div>
          ) : (
            <div className="space-y-4">
              {doctorHospitals.map((dh) => (
                <div key={dh.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-border/50 bg-card hover:shadow-sm transition-shadow gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-foreground">{dh.hospitals.name}</h4>
                      {dh.is_primary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#2563EB]/10 text-[#2563EB]">
                          <Star className="w-3 h-3 fill-[#2563EB]" /> Primary
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {dh.hospitals.address}, {dh.hospitals.city}, {dh.hospitals.state} {dh.hospitals.zip_code}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!dh.is_primary && (
                      <Button variant="outline" size="sm" onClick={() => handleSetPrimary(dh.id)}>
                        Make Primary
                      </Button>
                    )}
                    <Button variant="destructive" size="sm" onClick={() => handleRemoveLink(dh.id)}>
                      Unlink
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Available Hospitals Directory */}
      <Card className="card-healthcare">
        <CardHeader>
          <CardTitle className="text-lg">Directory</CardTitle>
          <p className="text-sm text-muted-foreground">Search and link existing facilities to your profile.</p>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {hospitals.filter(h => !linkedHospitalIds.includes(h.id)).map(hospital => (
              <div key={hospital.id} className="p-4 rounded-xl border border-border/50 bg-card/50">
                <h4 className="font-medium text-foreground truncate">{hospital.name}</h4>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[32px]">
                  {hospital.address}, {hospital.city}
                </p>
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="w-full mt-4 gap-2"
                  onClick={() => handleLinkHospital(hospital.id)}
                >
                  <LinkIcon className="w-3.5 h-3.5" /> Link Facility
                </Button>
              </div>
            ))}
            
            {hospitals.filter(h => !linkedHospitalIds.includes(h.id)).length === 0 && (
              <div className="col-span-full text-center py-6 text-muted-foreground text-sm">
                All available facilities are already linked to your profile.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
