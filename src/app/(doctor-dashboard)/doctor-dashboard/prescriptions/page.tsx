'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Pill, Plus, Search, Calendar, User, 
  Save, X, FileText, AlertCircle
} from 'lucide-react';
import { getDoctorPrescriptions, createQuickPrescription, getPrescriptionTemplates, savePrescriptionTemplate } from '@/app/actions/doctorDashboard';
import { toast } from 'sonner';


export default function DoctorPrescriptionsPage() {
  const [prescriptionsHistory, setPrescriptionsHistory] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [selectedPatient, setSelectedPatient] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedPharmacy, setSelectedPharmacy] = useState('');
  const [medicines, setMedicines] = useState([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
  
  // Template States
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const res = await getDoctorPrescriptions();
    if (res.success) {
      setPrescriptionsHistory(res.prescriptions || []);
      setPatients(res.patients || []);
      setPharmacies(res.pharmacies || []);
    }
    const templatesRes = await getPrescriptionTemplates();
    if (templatesRes.success) {
      setTemplates(templatesRes.templates || []);
    }
    setLoading(false);
  };

  const handleApplyTemplate = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setMedicines(template.medications || [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
      toast.success(`Applied template "${template.template_name}"`);
    }
  };

  const handleAddMedicine = () => {
    setMedicines([...medicines, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
  };

  const handleUpdateMedicine = (index: number, field: string, value: string) => {
    const newMedicines = [...medicines];
    newMedicines[index] = { ...newMedicines[index], [field]: value };
    setMedicines(newMedicines);
  };

  const handleRemoveMedicine = (index: number) => {
    const newMedicines = [...medicines];
    newMedicines.splice(index, 1);
    setMedicines(newMedicines);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    // Filter out empty rows
    const validMedicines = medicines.filter(m => m.name.trim() !== '');
    if (validMedicines.length === 0) return;

    // If checked, save template
    if (saveAsTemplate && newTemplateName.trim()) {
      await savePrescriptionTemplate(newTemplateName, validMedicines);
    }

    const res = await createQuickPrescription({
      profileId: selectedPatient,
      diagnosis,
      notes,
      medicines: validMedicines,
      pharmacyId: selectedPharmacy || undefined,
    });

    if (res.success) {
      if (res.pharmacyId) {
        fetch('/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pharmacyId: res.pharmacyId,
            title: 'New Prescription Received!',
            body: `Dr. ${res.doctorName} forwarded a new prescription for ${res.patientName}.`,
            url: '/pharmacy-dashboard/pharmacy/orders'
          })
        }).catch(console.error);
      }
      setIsCreating(false);
      resetForm();
      fetchData();
    }
  };

  const resetForm = () => {
    setSelectedPatient('');
    setDiagnosis('');
    setNotes('');
    setSelectedPharmacy('');
    setMedicines([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
    setSaveAsTemplate(false);
    setNewTemplateName('');
    setSelectedTemplate('');
  };

  const filteredHistory = prescriptionsHistory.filter(v => 
    v.patient_profiles?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.prescriptions_given?.some((m: any) => m.name?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Prescriptions</h1>
          <p className="text-gray-500 mt-1">Write new prescriptions and view prescribing history</p>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-sm hover:shadow-md"
          >
            <Plus className="w-5 h-5" />
            Write Prescription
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
                <Pill className="w-6 h-6 text-indigo-600" />
                Digital Prescription Pad
              </h2>
              <button 
                onClick={() => setIsCreating(false)}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Template Selection */}
              {templates.length > 0 && (
                <div className="bg-indigo-50/30 p-4 rounded-2xl border border-indigo-100/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold text-indigo-950">Apply Prescription Template</h4>
                    <p className="text-xs text-slate-500">Speed up your workflow using saved standard treatments.</p>
                  </div>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => handleApplyTemplate(e.target.value)}
                    className="w-full sm:w-64 px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white text-sm"
                  >
                    <option value="">Choose a template...</option>
                    {templates.map(t => (
                      <option key={t.id} value={t.id}>{t.template_name}</option>
                    ))}
                  </select>
                </div>
              )}
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Route to Pharmacy (Optional)</label>
                  <select
                    value={selectedPharmacy}
                    onChange={(e) => setSelectedPharmacy(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  >
                    <option value="">Do not route to pharmacy</option>
                    {pharmacies.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis (Optional)</label>
                  <input
                    type="text"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g., Hypertension"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  />
                </div>
              </div>

              {/* Medicines List */}
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-gray-900">Medications</h3>
                </div>
                
                <div className="space-y-4">
                  {medicines.map((m, idx) => (
                    <div key={idx} className="bg-gray-50/50 p-4 rounded-xl border border-gray-200 relative group">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-4">
                          <label className="block text-xs font-medium text-gray-500 mb-1">Medicine Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g., Amoxicillin 500mg"
                            value={m.name}
                            onChange={(e) => handleUpdateMedicine(idx, 'name', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-gray-500 mb-1">Dosage</label>
                          <input
                            type="text"
                            placeholder="1 pill"
                            value={m.dosage}
                            onChange={(e) => handleUpdateMedicine(idx, 'dosage', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-xs font-medium text-gray-500 mb-1">Frequency</label>
                          <input
                            type="text"
                            placeholder="Twice a day (1-0-1)"
                            value={m.frequency}
                            onChange={(e) => handleUpdateMedicine(idx, 'frequency', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-xs font-medium text-gray-500 mb-1">Duration</label>
                          <input
                            type="text"
                            placeholder="5 Days"
                            value={m.duration}
                            onChange={(e) => handleUpdateMedicine(idx, 'duration', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>
                        <div className="md:col-span-12">
                          <label className="block text-xs font-medium text-gray-500 mb-1">Special Instructions</label>
                          <input
                            type="text"
                            placeholder="e.g., Take after food"
                            value={m.instructions}
                            onChange={(e) => handleUpdateMedicine(idx, 'instructions', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>
                      </div>
                      
                      {medicines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMedicine(idx)}
                          className="absolute -top-2 -right-2 bg-red-100 text-red-600 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  
                  <button
                    type="button"
                    onClick={handleAddMedicine}
                    className="w-full py-3 border-2 border-dashed border-gray-200 text-gray-500 rounded-xl hover:bg-gray-50 hover:text-indigo-600 hover:border-indigo-200 transition-all font-medium flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" /> Add another medicine
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Advice / Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Dietary restrictions, rest advice..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50 resize-none"
                />
              </div>

              {/* Save as Template Toggle */}
              <div className="flex flex-col sm:flex-row gap-4 items-center bg-indigo-50/30 p-4 rounded-2xl border border-indigo-100/50">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={saveAsTemplate}
                    onChange={(e) => setSaveAsTemplate(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  Save prescription as reusable template
                </label>
                {saveAsTemplate && (
                  <input 
                    type="text"
                    placeholder="Template Name (e.g. Cold & Cough Treatment)"
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    required={saveAsTemplate}
                    className="flex-1 px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                )}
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
                  disabled={!selectedPatient || !medicines.some(m => m.name.trim() !== '')}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  Issue Prescription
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
                placeholder="Search history by patient, medicine..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white/50 backdrop-blur-sm"
              />
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : filteredHistory.length > 0 ? (
              <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
                {filteredHistory.map((visit) => (
                  <div key={visit.id} className="card-healthcare p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center">
                            <User className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{visit.patient_profiles?.name}</h3>
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(visit.visit_date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        {visit.diagnosis && (
                          <span className="text-xs font-medium bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">
                            {visit.diagnosis}
                          </span>
                        )}
                      </div>

                      <div className="space-y-3 mt-4 pt-4 border-t border-gray-100">
                        {visit.prescriptions_given?.map((med: any, i: number) => (
                          <div key={i} className="flex items-start gap-3 bg-gray-50/50 p-3 rounded-lg border border-gray-100">
                            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                              <Pill className="w-4 h-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-sm text-gray-900">{med.name}</p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {[med.dosage, med.frequency, med.duration].filter(Boolean).join(' • ')}
                              </p>
                              {med.instructions && (
                                <p className="text-xs text-indigo-600 mt-1 italic">
                                  Note: {med.instructions}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="mt-4 flex justify-end">
                      <button className="text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-lg transition-colors flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Print / PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white/50 backdrop-blur-sm rounded-2xl border border-gray-200 border-dashed">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-900">No prescriptions found</h3>
                <p className="text-gray-500 mt-1">You haven't issued any digital prescriptions yet.</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
