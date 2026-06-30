'use client';

import React, { useEffect, useState } from 'react';
import { getPendingDoctors, getAllDoctors, verifyDoctor, getDocumentUrl, getPendingPharmacies, getAllPharmacies, verifyPharmacy, getPendingHospitals, getAllHospitals, verifyHospital, getPendingDiagnosticCenters, getAllDiagnosticCenters, verifyDiagnosticCenter } from '@/app/actions/admin';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Stethoscope, Loader2, MapPin, Phone, Mail, FileText, Ban } from 'lucide-react';
import { toast } from 'sonner';

export default function DoctorDirectoryPage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'all' | 'pending-pharmacies' | 'all-pharmacies' | 'pending-hospitals' | 'all-hospitals' | 'pending-diagnostic' | 'all-diagnostic'>('pending');
  const [pendingDoctors, setPendingDoctors] = useState<any[]>([]);
  const [allDoctors, setAllDoctors] = useState<any[]>([]);
  const [pendingPharmacies, setPendingPharmacies] = useState<any[]>([]);
  const [allPharmacies, setAllPharmacies] = useState<any[]>([]);
  const [pendingHospitals, setPendingHospitals] = useState<any[]>([]);
  const [allHospitals, setAllHospitals] = useState<any[]>([]);
  const [pendingDiagnosticCenters, setPendingDiagnosticCenters] = useState<any[]>([]);
  const [allDiagnosticCenters, setAllDiagnosticCenters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'pending') {
        const doctorsData = await getPendingDoctors();
        setPendingDoctors(doctorsData || []);
      } else if (activeTab === 'all') {
        const doctorsData = await getAllDoctors();
        setAllDoctors(doctorsData || []);
      } else if (activeTab === 'pending-pharmacies') {
        const pharmaciesData = await getPendingPharmacies();
        setPendingPharmacies(pharmaciesData || []);
      } else if (activeTab === 'all-pharmacies') {
        const pharmaciesData = await getAllPharmacies();
        setAllPharmacies(pharmaciesData || []);
      } else if (activeTab === 'pending-hospitals') {
        const hospitalsData = await getPendingHospitals();
        setPendingHospitals(hospitalsData || []);
      } else if (activeTab === 'all-hospitals') {
        const hospitalsData = await getAllHospitals();
        setAllHospitals(hospitalsData || []);
      } else if (activeTab === 'pending-diagnostic') {
        const diagnosticData = await getPendingDiagnosticCenters();
        setPendingDiagnosticCenters(diagnosticData || []);
      } else if (activeTab === 'all-diagnostic') {
        const diagnosticData = await getAllDiagnosticCenters();
        setAllDiagnosticCenters(diagnosticData || []);
      }
    } catch (error) {
      toast.error('Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (doctorId: string, status: 'verified' | 'rejected') => {
    setProcessingId(doctorId);
    try {
      await verifyDoctor(doctorId, status);
      toast.success(`Doctor successfully ${status}`);
      if (activeTab === 'pending') {
        setPendingDoctors(prev => prev.filter(d => d.id !== doctorId));
      } else {
        loadData(); // Reload to update status badge
      }
    } catch (error) {
      toast.error(`Failed to ${status} doctor`);
    } finally {
      setProcessingId(null);
    }
  };

  const handlePharmacyVerification = async (pharmacyId: string, status: 'verified' | 'rejected') => {
    setProcessingId(pharmacyId);
    try {
      await verifyPharmacy(pharmacyId, status);
      toast.success(`Pharmacy successfully ${status}`);
      if (activeTab === 'pending-pharmacies') {
        setPendingPharmacies(prev => prev.filter(p => p.id !== pharmacyId));
      } else {
        loadData();
      }
    } catch (error) {
      toast.error(`Failed to ${status} pharmacy`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleHospitalVerification = async (hospitalId: string, status: 'verified' | 'rejected') => {
    setProcessingId(hospitalId);
    try {
      await verifyHospital(hospitalId, status);
      toast.success(`Hospital successfully ${status}`);
      if (activeTab === 'pending-hospitals') {
        setPendingHospitals(prev => prev.filter(h => h.id !== hospitalId));
      } else {
        loadData();
      }
    } catch (error) {
      toast.error(`Failed to ${status} hospital`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDiagnosticVerification = async (centerId: string, status: 'verified' | 'rejected') => {
    setProcessingId(centerId);
    try {
      await verifyDiagnosticCenter(centerId, status);
      toast.success(`Diagnostic Center successfully ${status}`);
      if (activeTab === 'pending-diagnostic') {
        setPendingDiagnosticCenters(prev => prev.filter(c => c.id !== centerId));
      } else {
        loadData();
      }
    } catch (error) {
      toast.error(`Failed to ${status} diagnostic center`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleViewDocument = async (path: string, bucket: 'doctor-documents' | 'pharmacy-documents' | 'hospital-documents' | 'diagnostic-documents' = 'doctor-documents') => {
    try {
      const url = await getDocumentUrl(path, bucket);
      window.open(url, '_blank');
    } catch (error) {
      toast.error('Failed to open document');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Doctor Directory</h1>
        <p className="text-muted-foreground mt-1">Review pending registrations and manage verified doctors.</p>
      </div>

      <div className="flex border-b border-border/50 overflow-x-auto whitespace-nowrap hide-scrollbar">
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pending' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending Doctors
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'all' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('all')}
        >
          All Doctors
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pending-pharmacies' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('pending-pharmacies')}
        >
          Pending Pharmacies
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'all-pharmacies' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('all-pharmacies')}
        >
          All Pharmacies
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pending-hospitals' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('pending-hospitals')}
        >
          Pending Hospitals
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'all-hospitals' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('all-hospitals')}
        >
          All Hospitals
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pending-diagnostic' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('pending-diagnostic')}
        >
          Pending Diagnostic Centers
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'all-diagnostic' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('all-diagnostic')}
        >
          All Diagnostic Centers
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : activeTab === 'pending' ? (
        // Pending Review Tab
        pendingDoctors.length > 0 ? (
          <div className="grid gap-6">
            {pendingDoctors.map((doc) => (
              <Card key={doc.id} className="overflow-hidden border-amber-200/50 dark:border-amber-900/50 bg-amber-50/10 dark:bg-amber-950/10">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{doc.name}</h3>
                          <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200">
                            Pending Review
                          </Badge>
                        </div>
                        <p className="text-primary font-medium mt-1">{doc.qualification} • {doc.specialization}</p>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <FileText className="w-4 h-4" />
                          <span className="font-medium text-foreground">License:</span> {doc.medical_license_number}
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Location:</span> {doc.city}, {doc.state}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="w-4 h-4" />
                          <span className="font-medium text-foreground">Email:</span> {doc.email}
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {doc.phone}
                        </div>
                      </div>
                    </div>
                    
                    {/* Documents Section */}
                    {doc.verification_documents && doc.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {doc.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button 
                                key={idx} 
                                variant="outline" 
                                size="sm" 
                                className="bg-background/50 hover:bg-background border-border"
                                onClick={() => handleViewDocument(docPath)}
                              >
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    <Button 
                      className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm"
                      disabled={processingId === doc.id}
                      onClick={() => handleVerification(doc.id, 'verified')}
                    >
                      {processingId === doc.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Approve
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      disabled={processingId === doc.id}
                      onClick={() => handleVerification(doc.id, 'rejected')}
                    >
                      {processingId === doc.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <Stethoscope className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground">Queue Empty</h3>
              <p className="text-muted-foreground mt-2">There are no pending doctor registrations.</p>
            </CardContent>
          </Card>
        )
      ) : activeTab === 'all' ? (
        // All Verified Doctors Tab
        allDoctors.length > 0 ? (
          <div className="grid gap-6">
            {allDoctors.map((doc) => (
              <Card key={doc.id} className="overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{doc.name}</h3>
                          {doc.verification_status === 'verified' ? (
                            <Badge variant="outline" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200">
                              Verified
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200">
                              Rejected
                            </Badge>
                          )}
                        </div>
                        <p className="text-primary font-medium mt-1">{doc.qualification} • {doc.specialization}</p>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <FileText className="w-4 h-4" />
                          <span className="font-medium text-foreground">License:</span> {doc.medical_license_number}
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Location:</span> {doc.city}, {doc.state}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="w-4 h-4" />
                          <span className="font-medium text-foreground">Email:</span> {doc.email}
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {doc.phone}
                        </div>
                      </div>
                    </div>
                    
                    {/* Documents Section */}
                    {doc.verification_documents && doc.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {doc.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button 
                                key={idx} 
                                variant="outline" 
                                size="sm" 
                                className="bg-background/50 hover:bg-background border-border"
                                onClick={() => handleViewDocument(docPath)}
                              >
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    {doc.verification_status === 'verified' ? (
                      <Button 
                        variant="outline" 
                        className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                        disabled={processingId === doc.id}
                        onClick={() => handleVerification(doc.id, 'rejected')}
                      >
                        {processingId === doc.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Ban className="w-4 h-4 mr-2" />}
                        Revoke Access
                      </Button>
                    ) : (
                      <Button 
                        className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm"
                        disabled={processingId === doc.id}
                        onClick={() => handleVerification(doc.id, 'verified')}
                      >
                        {processingId === doc.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                        Restore Access
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <Stethoscope className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground">No Verified Doctors</h3>
              <p className="text-muted-foreground mt-2">There are no approved doctors on the platform yet.</p>
            </CardContent>
          </Card>
        )
      ) : activeTab === 'pending-pharmacies' ? (
        // Pending Pharmacies Tab
        pendingPharmacies.length > 0 ? (
          <div className="grid gap-6">
            {pendingPharmacies.map((pharmacy) => (
              <Card key={pharmacy.id} className="overflow-hidden border-amber-200/50 dark:border-amber-900/50 bg-amber-50/10 dark:bg-amber-950/10">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{pharmacy.name}</h3>
                          <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200">
                            Pending Review
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Address:</span> {pharmacy.address}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {pharmacy.contact_number}
                        </div>
                      </div>
                    </div>
                    
                    {/* Documents Section */}
                    {pharmacy.verification_documents && pharmacy.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {pharmacy.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button 
                                key={idx} 
                                variant="outline" 
                                size="sm" 
                                className="bg-background/50 hover:bg-background border-border"
                                onClick={() => handleViewDocument(docPath, 'pharmacy-documents')}
                              >
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    <Button 
                      className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm"
                      disabled={processingId === pharmacy.id}
                      onClick={() => handlePharmacyVerification(pharmacy.id, 'verified')}
                    >
                      {processingId === pharmacy.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Approve
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      disabled={processingId === pharmacy.id}
                      onClick={() => handlePharmacyVerification(pharmacy.id, 'rejected')}
                    >
                      {processingId === pharmacy.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <Ban className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground">Queue Empty</h3>
              <p className="text-muted-foreground mt-2">There are no pending pharmacy registrations.</p>
            </CardContent>
          </Card>
        )
      ) : activeTab === 'all-pharmacies' ? (
        // All Verified Pharmacies Tab
        allPharmacies.length > 0 ? (
          <div className="grid gap-6">
            {allPharmacies.map((pharmacy) => (
              <Card key={pharmacy.id} className="overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{pharmacy.name}</h3>
                          {pharmacy.verification_status === 'verified' ? (
                            <Badge variant="outline" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200">
                              Verified
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200">
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Address:</span> {pharmacy.address}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {pharmacy.contact_number}
                        </div>
                      </div>
                    </div>
                    
                    {/* Documents Section */}
                    {pharmacy.verification_documents && pharmacy.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {pharmacy.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button 
                                key={idx} 
                                variant="outline" 
                                size="sm" 
                                className="bg-background/50 hover:bg-background border-border"
                                onClick={() => handleViewDocument(docPath, 'pharmacy-documents')}
                              >
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    {pharmacy.verification_status === 'verified' ? (
                      <Button 
                        variant="outline" 
                        className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                        disabled={processingId === pharmacy.id}
                        onClick={() => handlePharmacyVerification(pharmacy.id, 'rejected')}
                      >
                        {processingId === pharmacy.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Ban className="w-4 h-4 mr-2" />}
                        Revoke Access
                      </Button>
                    ) : (
                      <Button 
                        className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm"
                        disabled={processingId === pharmacy.id}
                        onClick={() => handlePharmacyVerification(pharmacy.id, 'verified')}
                      >
                        {processingId === pharmacy.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                        Restore Access
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <Ban className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground">No Verified Pharmacies</h3>
              <p className="text-muted-foreground mt-2">There are no approved pharmacies on the platform yet.</p>
            </CardContent>
          </Card>
        )
      ) : activeTab === 'pending-hospitals' ? (
        // Pending Hospitals
        pendingHospitals.length > 0 ? (
          <div className="grid gap-6">
            {pendingHospitals.map((hospital) => (
              <Card key={hospital.id} className="overflow-hidden border-amber-200/50 dark:border-amber-900/50 bg-amber-50/10 dark:bg-amber-950/10">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{hospital.name}</h3>
                          <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200">
                            Pending Review
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Address:</span> {hospital.address_line1}, {hospital.city}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {hospital.phone}
                        </div>
                      </div>
                    </div>
                    {hospital.verification_documents && hospital.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {hospital.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button key={idx} variant="outline" size="sm" className="bg-background/50 hover:bg-background border-border" onClick={() => handleViewDocument(docPath, 'hospital-documents')}>
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    <Button className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm" disabled={processingId === hospital.id} onClick={() => handleHospitalVerification(hospital.id, 'verified')}>
                      {processingId === hospital.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />} Approve
                    </Button>
                    <Button variant="outline" className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" disabled={processingId === hospital.id} onClick={() => handleHospitalVerification(hospital.id, 'rejected')}>
                      {processingId === hospital.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />} Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed"><CardContent className="py-16 text-center"><Stethoscope className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" /><h3 className="text-xl font-medium text-foreground">Queue Empty</h3><p className="text-muted-foreground mt-2">No pending hospitals.</p></CardContent></Card>
        )
      ) : activeTab === 'all-hospitals' ? (
        // All Hospitals
        allHospitals.length > 0 ? (
          <div className="grid gap-6">
            {allHospitals.map((hospital) => (
              <Card key={hospital.id} className="overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{hospital.name}</h3>
                          {hospital.verification_status === 'approved' ? (
                            <Badge variant="outline" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200">Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200">Rejected</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Address:</span> {hospital.address_line1}, {hospital.city}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {hospital.phone}
                        </div>
                      </div>
                    </div>
                    {hospital.verification_documents && hospital.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {hospital.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button key={idx} variant="outline" size="sm" className="bg-background/50 hover:bg-background border-border" onClick={() => handleViewDocument(docPath, 'hospital-documents')}>
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    {hospital.verification_status === 'approved' ? (
                      <Button variant="outline" className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" disabled={processingId === hospital.id} onClick={() => handleHospitalVerification(hospital.id, 'rejected')}>
                        {processingId === hospital.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Ban className="w-4 h-4 mr-2" />} Revoke Access
                      </Button>
                    ) : (
                      <Button className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm" disabled={processingId === hospital.id} onClick={() => handleHospitalVerification(hospital.id, 'verified')}>
                        {processingId === hospital.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />} Restore Access
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed"><CardContent className="py-16 text-center"><Ban className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" /><h3 className="text-xl font-medium text-foreground">No Verified Hospitals</h3><p className="text-muted-foreground mt-2">There are no approved hospitals.</p></CardContent></Card>
        )
      ) : activeTab === 'pending-diagnostic' ? (
        // Pending Diagnostic Centers
        pendingDiagnosticCenters.length > 0 ? (
          <div className="grid gap-6">
            {pendingDiagnosticCenters.map((center) => (
              <Card key={center.id} className="overflow-hidden border-amber-200/50 dark:border-amber-900/50 bg-amber-50/10 dark:bg-amber-950/10">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{center.name}</h3>
                          <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200">
                            Pending Review
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Address:</span> {center.address}, {center.city}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {center.phone}
                        </div>
                      </div>
                    </div>
                    {center.verification_documents && center.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {center.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button key={idx} variant="outline" size="sm" className="bg-background/50 hover:bg-background border-border" onClick={() => handleViewDocument(docPath, 'diagnostic-documents')}>
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    <Button className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm" disabled={processingId === center.id} onClick={() => handleDiagnosticVerification(center.id, 'verified')}>
                      {processingId === center.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />} Approve
                    </Button>
                    <Button variant="outline" className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" disabled={processingId === center.id} onClick={() => handleDiagnosticVerification(center.id, 'rejected')}>
                      {processingId === center.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />} Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed"><CardContent className="py-16 text-center"><Stethoscope className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" /><h3 className="text-xl font-medium text-foreground">Queue Empty</h3><p className="text-muted-foreground mt-2">No pending diagnostic centers.</p></CardContent></Card>
        )
      ) : activeTab === 'all-diagnostic' ? (
        // All Diagnostic Centers
        allDiagnosticCenters.length > 0 ? (
          <div className="grid gap-6">
            {allDiagnosticCenters.map((center) => (
              <Card key={center.id} className="overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">{center.name}</h3>
                          {center.verification_status === 'approved' ? (
                            <Badge variant="outline" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200">Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200">Rejected</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium text-foreground">Address:</span> {center.address}, {center.city}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="w-4 h-4" />
                          <span className="font-medium text-foreground">Phone:</span> {center.phone}
                        </div>
                      </div>
                    </div>
                    {center.verification_documents && center.verification_documents.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Verification Documents</h4>
                        <div className="flex flex-wrap gap-2">
                          {center.verification_documents.map((docPath: string, idx: number) => {
                            const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                            return (
                              <Button key={idx} variant="outline" size="sm" className="bg-background/50 hover:bg-background border-border" onClick={() => handleViewDocument(docPath, 'diagnostic-documents')}>
                                <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                {fileName}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-muted/30 p-6 md:w-64 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-border/50">
                    {center.verification_status === 'approved' ? (
                      <Button variant="outline" className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" disabled={processingId === center.id} onClick={() => handleDiagnosticVerification(center.id, 'rejected')}>
                        {processingId === center.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Ban className="w-4 h-4 mr-2" />} Revoke Access
                      </Button>
                    ) : (
                      <Button className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white shadow-sm" disabled={processingId === center.id} onClick={() => handleDiagnosticVerification(center.id, 'verified')}>
                        {processingId === center.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />} Restore Access
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed"><CardContent className="py-16 text-center"><Ban className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" /><h3 className="text-xl font-medium text-foreground">No Verified Diagnostic Centers</h3><p className="text-muted-foreground mt-2">There are no approved diagnostic centers.</p></CardContent></Card>
        )
      ) : null}
    </div>
  );
}
