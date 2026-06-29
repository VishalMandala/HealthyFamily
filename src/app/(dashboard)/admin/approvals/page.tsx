'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  BadgeCheck, 
  XCircle, 
  Stethoscope, 
  Store, 
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { getPendingApprovals, updateEntityVerificationStatus } from '@/app/actions/admin-approvals';
import { format } from 'date-fns';

export default function AdminApprovalsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const data = await getPendingApprovals();
      setDoctors(data.doctors);
      setPharmacies(data.pharmacies);
    } catch (err: any) {
      toast.error('Failed to load pending approvals: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (type: 'doctor' | 'pharmacy', id: string, status: 'approved' | 'rejected') => {
    try {
      await updateEntityVerificationStatus(type, id, status);
      toast.success(`${type === 'doctor' ? 'Doctor' : 'Pharmacy'} has been ${status}!`);
      
      // Remove from list
      if (type === 'doctor') {
        setDoctors(prev => prev.filter(d => d.id !== id));
      } else {
        setPharmacies(prev => prev.filter(p => p.id !== id));
      }
    } catch (err: any) {
      toast.error(`Failed to ${status} ${type}: ` + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-20 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="p-3 bg-primary/10 rounded-xl">
          <ShieldCheck className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Admin Approvals</h1>
          <p className="text-muted-foreground mt-1">
            Review and verify new medical professionals and pharmacies.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid gap-8">
          
          {/* DOCTORS SECTION */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-blue-500" />
              Pending Doctors ({doctors.length})
            </h2>
            
            {doctors.length === 0 ? (
              <Card className="border-dashed shadow-none bg-transparent">
                <CardContent className="flex flex-col items-center justify-center p-10 text-muted-foreground">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-3" />
                  <p>All doctors are verified!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {doctors.map(doctor => (
                  <Card key={doctor.id} className="overflow-hidden border-blue-500/20 bg-blue-500/5">
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-lg">{doctor.name}</h3>
                          <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
                        </div>
                        <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                          <Clock className="w-3 h-3 mr-1" /> Pending
                        </Badge>
                      </div>
                      
                      <div className="mt-4 space-y-2 text-sm">
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Qual:</span>
                          <span>{doctor.qualification || 'Not provided'}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Email:</span>
                          <span>{doctor.email}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Phone:</span>
                          <span>{doctor.phone}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Applied:</span>
                          <span>{format(new Date(doctor.created_at), 'MMM d, yyyy')}</span>
                        </div>
                      </div>

                      <div className="mt-6 flex gap-3">
                        <Button 
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" 
                          onClick={() => handleUpdateStatus('doctor', doctor.id, 'approved')}
                        >
                          <BadgeCheck className="w-4 h-4 mr-2" /> Approve
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1 border-destructive/50 text-destructive hover:bg-destructive/10"
                          onClick={() => handleUpdateStatus('doctor', doctor.id, 'rejected')}
                        >
                          <XCircle className="w-4 h-4 mr-2" /> Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* PHARMACIES SECTION */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Store className="w-5 h-5 text-purple-500" />
              Pending Pharmacies ({pharmacies.length})
            </h2>
            
            {pharmacies.length === 0 ? (
              <Card className="border-dashed shadow-none bg-transparent">
                <CardContent className="flex flex-col items-center justify-center p-10 text-muted-foreground">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-3" />
                  <p>All pharmacies are verified!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {pharmacies.map(pharmacy => (
                  <Card key={pharmacy.id} className="overflow-hidden border-purple-500/20 bg-purple-500/5">
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-lg">{pharmacy.name}</h3>
                          <p className="text-sm text-muted-foreground">{pharmacy.city}, {pharmacy.state}</p>
                        </div>
                        <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                          <Clock className="w-3 h-3 mr-1" /> Pending
                        </Badge>
                      </div>
                      
                      <div className="mt-4 space-y-2 text-sm">
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Address:</span>
                          <span className="truncate">{pharmacy.address_line1}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Phone:</span>
                          <span>{pharmacy.contact_number}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Docs:</span>
                          <span className="text-purple-600 font-medium">
                            {Array.isArray(pharmacy.verification_documents) ? pharmacy.verification_documents.length : 0} uploaded
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-medium text-muted-foreground w-20">Applied:</span>
                          <span>{format(new Date(pharmacy.created_at), 'MMM d, yyyy')}</span>
                        </div>
                      </div>

                      {Array.isArray(pharmacy.verification_documents) && pharmacy.verification_documents.length > 0 && (
                        <div className="mt-3 p-2 bg-purple-500/10 rounded-lg flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-purple-600 mt-0.5" />
                          <p className="text-xs text-purple-700">
                            Please review the uploaded documents in the storage bucket before approving.
                          </p>
                        </div>
                      )}

                      <div className="mt-6 flex gap-3">
                        <Button 
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleUpdateStatus('pharmacy', pharmacy.id, 'approved')}
                        >
                          <BadgeCheck className="w-4 h-4 mr-2" /> Approve
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1 border-destructive/50 text-destructive hover:bg-destructive/10"
                          onClick={() => handleUpdateStatus('pharmacy', pharmacy.id, 'rejected')}
                        >
                          <XCircle className="w-4 h-4 mr-2" /> Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

        </div>
      )}
    </div>
  );
}
