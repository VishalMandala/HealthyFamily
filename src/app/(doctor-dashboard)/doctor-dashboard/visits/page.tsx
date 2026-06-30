'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Plus, Search, Calendar, User, 
  Stethoscope, Save, Pill, CheckCircle2, 
  X, AlertCircle, Clock 
} from 'lucide-react';
import { getDoctorVisits, createVisitRecord, getDiagnosticCenters } from '@/app/actions/doctorDashboard';
import { AIScribe } from './AIScribe';

export default function DoctorVisitsPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [selectedPatient, setSelectedPatient] = useState('');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  
  // AI Scribe State
  const [rawTranscript, setRawTranscript] = useState('');
  const [aiStructuredNotes, setAiStructuredNotes] = useState<any>(null);
  
  // Prescriptions State
  const [prescriptions, setPrescriptions] = useState([{ name: '', dosage: '', frequency: '', duration: '' }]);
  
  // Tests State
  const [tests, setTests] = useState([{ name: '', type: '', notes: '', centerId: '' }]);
  const [diagnosticCenters, setDiagnosticCenters] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [res, centers] = await Promise.all([
      getDoctorVisits(),
      getDiagnosticCenters()
    ]);
    if (res.success) {
      setVisits(res.visits || []);
      setPatients(res.patients || []);
    }
    setDiagnosticCenters(centers || []);
    setLoading(false);
  };

  const handleAddPrescription = () => {
    setPrescriptions([...prescriptions, { name: '', dosage: '', frequency: '', duration: '' }]);
  };

  const handleUpdatePrescription = (index: number, field: string, value: string) => {
    const newPrescriptions = [...prescriptions];
    newPrescriptions[index] = { ...newPrescriptions[index], [field]: value };
    setPrescriptions(newPrescriptions);
  };

  const handleRemovePrescription = (index: number) => {
    const newPrescriptions = [...prescriptions];
    newPrescriptions.splice(index, 1);
    setPrescriptions(newPrescriptions);
  };

  const handleAddTest = () => {
    setTests([...tests, { name: '', type: '', notes: '', centerId: '' }]);
  };

  const handleUpdateTest = (index: number, field: string, value: string) => {
    const newTests = [...tests];
    newTests[index] = { ...newTests[index], [field]: value };
    setTests(newTests);
  };

  const handleRemoveTest = (index: number) => {
    const newTests = [...tests];
    newTests.splice(index, 1);
    setTests(newTests);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !reason) return;

    // Filter out empty rows
    const validPrescriptions = prescriptions.filter(p => p.name.trim() !== '');
    const validTests = tests.filter(t => t.name.trim() !== '');

    const res = await createVisitRecord({
      profileId: selectedPatient,
      visitDate,
      reason,
      diagnosis,
      notes,
      prescriptions: validPrescriptions,
      testsOrdered: validTests,
      followUpDate: followUpDate || undefined,
      rawTranscript,
      aiStructuredNotes
    });

    if (res.success) {
      setIsCreating(false);
      resetForm();
      fetchData();
    }
  };

  const resetForm = () => {
    setSelectedPatient('');
    setVisitDate(new Date().toISOString().split('T')[0]);
    setReason('');
    setDiagnosis('');
    setNotes('');
    setFollowUpDate('');
    setRawTranscript('');
    setAiStructuredNotes(null);
    setPrescriptions([{ name: '', dosage: '', frequency: '', duration: '' }]);
    setTests([{ name: '', type: '', notes: '', centerId: '' }]);
  };

  const filteredVisits = visits.filter(v => 
    v.patient_profiles?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Clinical Notes</h1>
          <p className="text-gray-500 mt-1">Manage patient visits, documentation, and care plans</p>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-sm hover:shadow-md"
          >
            <Plus className="w-5 h-5" />
            New Visit Record
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isCreating ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="card-healthcare p-6 md:p-8"
          >
            <div className="flex justify-between items-center mb-6 pb-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-6 h-6 text-indigo-600" />
                Document New Visit
              </h2>
              <button 
                onClick={() => setIsCreating(false)}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <AIScribe 
                onTranscriptionComplete={(data) => {
                  if (data.reason) setReason(data.reason);
                  if (data.diagnosis) setDiagnosis(data.diagnosis);
                  if (data.notes) setNotes(data.notes);
                  if (data.prescriptions && data.prescriptions.length > 0) {
                    setPrescriptions(data.prescriptions);
                  }
                  if (data.tests && data.tests.length > 0) {
                    setTests(data.tests);
                  }
                  
                  // Save state for database insertion
                  setRawTranscript("Mock audio transcript: Patient reports persistent dry cough for the last 4 days accompanied by low-grade fever. Vitals: BP 120/80, HR 85 bpm, Temp 99.8°F...");
                  setAiStructuredNotes(data);
                }} 
              />
              
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                  <select
                    required
                    value={selectedPatient}
                    onChange={(e) => setSelectedPatient(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  >
                    <option value="">Select a patient...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Visit Date *</label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  />
                </div>
              </div>

              {/* Clinical Details */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Chief Complaint / Reason *</label>
                  <input
                    type="text"
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g., Fever and persistent cough for 3 days"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis</label>
                  <input
                    type="text"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g., Acute Viral Bronchitis"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clinical Notes</label>
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Detailed observations, vitals, examination findings..."
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50 resize-none"
                  />
                </div>
              </div>

              {/* Prescriptions */}
              <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                    <Pill className="w-5 h-5 text-blue-600" />
                    Prescriptions
                  </h3>
                </div>
                
                <div className="space-y-4">
                  {prescriptions.map((p, idx) => (
                    <div key={idx} className="flex flex-wrap md:flex-nowrap gap-3 items-start">
                      <div className="flex-1 min-w-[200px]">
                        <input
                          type="text"
                          placeholder="Medicine Name"
                          value={p.name}
                          onChange={(e) => handleUpdatePrescription(idx, 'name', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="w-full md:w-32">
                        <input
                          type="text"
                          placeholder="Dosage"
                          value={p.dosage}
                          onChange={(e) => handleUpdatePrescription(idx, 'dosage', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="w-full md:w-32">
                        <input
                          type="text"
                          placeholder="Frequency"
                          value={p.frequency}
                          onChange={(e) => handleUpdatePrescription(idx, 'frequency', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="w-full md:w-32">
                        <input
                          type="text"
                          placeholder="Duration"
                          value={p.duration}
                          onChange={(e) => handleUpdatePrescription(idx, 'duration', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      {prescriptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePrescription(idx)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={handleAddPrescription}
                    className="text-sm text-blue-600 font-medium hover:text-blue-700 flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Add another medicine
                  </button>
                </div>
              </div>

              {/* Lab Tests */}
              <div className="bg-purple-50/50 p-6 rounded-2xl border border-purple-100">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-purple-600" />
                    Lab Tests Ordered
                  </h3>
                </div>
                
                <div className="space-y-4">
                  {tests.map((t, idx) => (
                    <div key={idx} className="flex flex-wrap md:flex-nowrap gap-3 items-start">
                      <div className="flex-1 min-w-[200px]">
                        <input
                          type="text"
                          placeholder="Test Name"
                          value={t.name}
                          onChange={(e) => handleUpdateTest(idx, 'name', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="flex-1 min-w-[150px]">
                        <input
                          type="text"
                          placeholder="Type (e.g. Blood, Imaging)"
                          value={t.type}
                          onChange={(e) => handleUpdateTest(idx, 'type', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="flex-1 min-w-[200px]">
                        <input
                          type="text"
                          placeholder="Notes/Instructions"
                          value={t.notes}
                          onChange={(e) => handleUpdateTest(idx, 'notes', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="flex-1 min-w-[150px]">
                        <select
                          value={t.centerId || ''}
                          onChange={(e) => handleUpdateTest(idx, 'centerId', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white"
                        >
                          <option value="">Assign Center (Optional)</option>
                          {diagnosticCenters.map(dc => (
                            <option key={dc.id} value={dc.id}>{dc.name} ({dc.city})</option>
                          ))}
                        </select>
                      </div>
                      {tests.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTest(idx)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={handleAddTest}
                    className="text-sm text-purple-600 font-medium hover:text-purple-700 flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Add another test
                  </button>
                </div>
              </div>

              {/* Follow Up */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Date (Optional)</label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-6 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-sm transition-all flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  Save Visit Record
                </button>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search visits by patient, diagnosis..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white/50 backdrop-blur-sm"
              />
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : filteredVisits.length > 0 ? (
              <div className="grid gap-4">
                {filteredVisits.map((visit) => (
                  <div key={visit.id} className="card-healthcare p-6 hover:shadow-md transition-all">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center flex-shrink-0">
                          <User className="w-6 h-6 text-indigo-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{visit.patient_profiles?.name}</h3>
                          <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {new Date(visit.visit_date).toLocaleDateString()}
                            </span>
                            {visit.diagnosis && (
                              <>
                                <span>•</span>
                                <span className="font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                                  {visit.diagnosis}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-gray-600 mt-2 text-sm line-clamp-2">{visit.reason}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 md:self-end">
                        {visit.prescriptions_given && visit.prescriptions_given.length > 0 && (
                          <span className="flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100">
                            <Pill className="w-3.5 h-3.5" />
                            {visit.prescriptions_given.length} Rx
                          </span>
                        )}
                        {visit.tests_ordered && visit.tests_ordered.length > 0 && (
                          <span className="flex items-center gap-1 text-xs font-medium text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                            <Stethoscope className="w-3.5 h-3.5" />
                            {visit.tests_ordered.length} Tests
                          </span>
                        )}
                        <button className="text-sm font-medium text-indigo-600 hover:text-indigo-700 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors">
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white/50 backdrop-blur-sm rounded-2xl border border-gray-200 border-dashed">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-900">No visits found</h3>
                <p className="text-gray-500 mt-1">You haven't documented any patient visits yet.</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
