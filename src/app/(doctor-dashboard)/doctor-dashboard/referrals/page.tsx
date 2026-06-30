'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building, Plus, Search, User, 
  ArrowRight, ArrowLeft, CheckCircle2, 
  X, AlertCircle, Clock, Stethoscope, Briefcase
} from 'lucide-react';
import { getReferrals, createReferral, updateReferralStatus, getSpecialists, getPatients } from '@/app/actions/doctorReferrals';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function ReferralsPage() {
  const [activeTab, setActiveTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [incoming, setIncoming] = useState<any[]>([]);
  const [outgoing, setOutgoing] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [specialistId, setSpecialistId] = useState('');
  const [patientId, setPatientId] = useState('');
  const [priority, setPriority] = useState<'routine' | 'urgent' | 'emergency'>('routine');
  const [clinicalNotes, setClinicalNotes] = useState('');

  // Mock search data (in a real app, this would be an API call to search doctors and patients)
  const [specialists, setSpecialists] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const res = await getReferrals();
    if (res.success) {
      setIncoming(res.incoming || []);
      setOutgoing(res.outgoing || []);
    }
    const specsRes = await getSpecialists();
    if (specsRes.success) {
      setSpecialists(specsRes.specialists || []);
    }
    const patientsRes = await getPatients();
    if (patientsRes.success) {
      setPatients(patientsRes.patients || []);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specialistId || !patientId) return;

    const res = await createReferral({
      specialistId,
      patientId,
      priority,
      clinicalNotes
    });

    if (res.success) {
      setIsCreating(false);
      resetForm();
      fetchData();
      toast.success("Referral sent successfully.");
    } else {
      toast.error("Failed to create referral: " + res.error);
    }
  };

  const resetForm = () => {
    setSpecialistId('');
    setPatientId('');
    setPriority('routine');
    setClinicalNotes('');
  };

  const handleStatusUpdate = async (id: string, status: 'accepted' | 'completed' | 'rejected') => {
    const res = await updateReferralStatus(id, status);
    if (res.success) {
      fetchData();
      toast.success(`Referral ${status}`);
    } else {
      toast.error("Failed to update status");
    }
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'emergency': return 'bg-red-100 text-red-700 border-red-200';
      case 'urgent': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'completed': return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 shadow-none">Completed</Badge>;
      case 'accepted': return <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-100 border-indigo-200 shadow-none">Accepted</Badge>;
      case 'rejected': return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200 shadow-none">Rejected</Badge>;
      default: return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200 shadow-none">Pending</Badge>;
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Referral Network</h1>
          <p className="text-gray-500 mt-1">Manage specialist referrals and track patient transfers.</p>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-sm hover:shadow-md"
          >
            <Plus className="w-5 h-5" />
            New Referral
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isCreating ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-3xl shadow-glass border border-gray-100 p-6 md:p-8"
          >
            <div className="flex justify-between items-center mb-6 pb-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <ArrowRight className="w-6 h-6 text-indigo-600" />
                Refer Patient to Specialist
              </h2>
              <button 
                onClick={() => setIsCreating(false)}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Patient *</label>
                  <select
                    required
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  >
                    <option value="">Choose patient...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Specialist *</label>
                  <select
                    required
                    value={specialistId}
                    onChange={(e) => setSpecialistId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50"
                  >
                    <option value="">Choose specialist...</option>
                    {specialists.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.specialization || 'General Practitioner'})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority Level</label>
                <div className="flex flex-wrap gap-4 mt-2">
                  {(['routine', 'urgent', 'emergency'] as const).map(p => (
                    <label key={p} className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="priority" 
                        value={p}
                        checked={priority === p}
                        onChange={(e) => setPriority(e.target.value as any)}
                        className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="capitalize text-sm font-medium text-gray-700">{p}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Clinical Notes & Reason for Referral *</label>
                <textarea
                  required
                  rows={4}
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Provide clinical context, relevant history, and questions for the specialist..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-gray-50/50 resize-none"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-6 py-2.5 rounded-xl font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-medium text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all"
                >
                  Send Referral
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
            {/* Tabs */}
            <div className="flex gap-2 p-1 bg-gray-100/80 w-fit rounded-xl">
              <button
                onClick={() => setActiveTab('incoming')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'incoming' 
                    ? 'bg-white text-indigo-700 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                Incoming Referrals
                {incoming.filter(r => r.status === 'pending').length > 0 && (
                  <span className="bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full text-xs">
                    {incoming.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('outgoing')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'outgoing' 
                    ? 'bg-white text-indigo-700 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
                Outgoing Referrals
              </button>
            </div>

            {/* List */}
            {loading ? (
              <div className="animate-pulse space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-32 bg-gray-100 rounded-3xl" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4">
                {(activeTab === 'incoming' ? incoming : outgoing).length === 0 ? (
                  <div className="text-center py-16 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                    <Building className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-lg font-medium text-gray-900">No {activeTab} referrals</h3>
                    <p className="text-gray-500">You don't have any {activeTab} referrals at the moment.</p>
                  </div>
                ) : (
                  (activeTab === 'incoming' ? incoming : outgoing).map((ref) => (
                    <div key={ref.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col md:flex-row gap-6 items-start">
                      <div className="flex-1 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl ${getPriorityColor(ref.priority)}`}>
                              <AlertCircle className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">
                                {ref.patient?.raw_user_meta_data?.full_name || 'Patient'}
                              </h3>
                              <p className="text-sm text-gray-500 flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                {new Date(ref.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          {getStatusBadge(ref.status)}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                            <p className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold">
                              {activeTab === 'incoming' ? 'Referred By' : 'Referred To'}
                            </p>
                            <div className="flex items-center gap-2">
                              <Stethoscope className="w-4 h-4 text-indigo-500" />
                              <span className="font-medium text-gray-900">
                                {activeTab === 'incoming' 
                                  ? ref.referring_doctor?.name || 'Unknown Doctor'
                                  : ref.specialist?.name || 'Unknown Doctor'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold">Clinical Notes</p>
                          <p className="text-sm text-gray-700 bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                            {ref.clinical_notes}
                          </p>
                        </div>
                      </div>

                      {/* Actions (Only for incoming pending) */}
                      {activeTab === 'incoming' && ref.status === 'pending' && (
                        <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto pt-2">
                          <button
                            onClick={() => handleStatusUpdate(ref.id, 'accepted')}
                            className="flex-1 md:flex-none flex justify-center items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-xl font-medium transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Accept
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(ref.id, 'rejected')}
                            className="flex-1 md:flex-none flex justify-center items-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 px-4 py-2 rounded-xl font-medium transition-colors"
                          >
                            <X className="w-4 h-4" />
                            Reject
                          </button>
                        </div>
                      )}
                      
                      {activeTab === 'incoming' && ref.status === 'accepted' && (
                        <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto pt-2">
                          <button
                            onClick={() => handleStatusUpdate(ref.id, 'completed')}
                            className="flex-1 md:flex-none flex justify-center items-center gap-2 bg-green-50 hover:bg-green-100 text-green-700 px-4 py-2 rounded-xl font-medium transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Mark Completed
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
