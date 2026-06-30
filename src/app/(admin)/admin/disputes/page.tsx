'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, Search, Filter, AlertTriangle, 
  MessageSquare, User, Building, Clock, 
  CheckCircle2, XCircle, ArrowRight, Save, Shield
} from 'lucide-react';
import { getPlatformDisputes, updateDisputeStatus, resolveRefundDispute } from '@/app/actions/adminDisputes';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Selected Dispute state
  const [selectedDispute, setSelectedDispute] = useState<any | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [disputeStatus, setDisputeStatus] = useState<any>('open');
  const [refundAmount, setRefundAmount] = useState<string>('');
  const [refunding, setRefunding] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const res = await getPlatformDisputes();
    if (res.success) {
      setDisputes(res.data || []);
    }
    setLoading(false);
  };

  const handleUpdate = async () => {
    if (!selectedDispute) return;
    
    const res = await updateDisputeStatus(selectedDispute.id, disputeStatus, adminNotes);
    if (res.success) {
      toast.success('Dispute updated successfully');
      setSelectedDispute(null);
      fetchData();
    } else {
      toast.error('Failed to update dispute');
    }
  };

  const handleRefundAction = async (action: 'refund' | 'reject') => {
    if (!selectedDispute) return;
    setRefunding(true);
    const amount = action === 'refund' ? Number(refundAmount || 0) : 0;
    const res = await resolveRefundDispute(selectedDispute.id, action, amount, adminNotes);
    if (res.success) {
      toast.success(action === 'refund' ? 'Refund processed successfully' : 'Refund request rejected');
      setSelectedDispute(null);
      fetchData();
    } else {
      toast.error(res.error || 'Failed to resolve refund');
    }
    setRefunding(false);
  };

  const filteredDisputes = disputes.filter(d => {
    const matchesSearch = d.reason.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.reporter?.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (s: string) => {
    switch(s) {
      case 'open': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'investigating': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'resolved': return 'bg-green-100 text-green-700 border-green-200';
      case 'dismissed': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getEntityTypeIcon = (type: string) => {
    switch(type) {
      case 'doctor': return <User className="w-4 h-4" />;
      case 'pharmacy': return <Building className="w-4 h-4" />;
      case 'hospital': return <Building className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Dispute Resolution Center</h1>
          <p className="text-gray-500 mt-1">Manage and resolve conflicts across the platform.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search disputes by reason or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-w-[160px]"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Dispute List */}
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-gray-100 rounded-2xl" />
              ))}
            </div>
          ) : filteredDisputes.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
              <ShieldCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-gray-900">No disputes found</h3>
              <p className="text-gray-500">Everything looks peaceful.</p>
            </div>
          ) : (
            filteredDisputes.map(dispute => (
              <motion.div
                key={dispute.id}
                layoutId={dispute.id}
                onClick={() => {
                  setSelectedDispute(dispute);
                  setDisputeStatus(dispute.status);
                  setAdminNotes(dispute.admin_notes || '');
                  setRefundAmount(dispute.appointment?.amount ? String(dispute.appointment.amount) : '');
                }}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  selectedDispute?.id === dispute.id 
                    ? 'border-primary bg-primary/5 shadow-md' 
                    : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 rounded-xl text-gray-600">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 truncate max-w-[200px] sm:max-w-[300px]">
                        {dispute.reason}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {new Date(dispute.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge className={`shadow-none ${getStatusColor(dispute.status)}`}>
                    {dispute.status}
                  </Badge>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-gray-600 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                  <div className="flex items-center gap-1.5">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>{dispute.reporter?.raw_user_meta_data?.full_name || dispute.reporter?.email || 'Unknown User'}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-300" />
                  <div className="flex items-center gap-1.5 font-medium capitalize">
                    {getEntityTypeIcon(dispute.reported_entity_type)}
                    <span>{dispute.reported_entity_type}</span>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Dispute Details Panel */}
        <div>
          <AnimatePresence mode="wait">
            {selectedDispute ? (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="bg-white border border-gray-200 rounded-3xl p-6 sticky top-24 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-100">
                  <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Manage Dispute</h2>
                    <p className="text-sm text-gray-500">ID: {selectedDispute.id.split('-')[0]}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Description</h4>
                    <p className="text-sm text-gray-700 bg-gray-50 p-4 rounded-xl border border-gray-100 leading-relaxed mb-4">
                      {selectedDispute.description || "No description provided."}
                    </p>
                  </div>

                  {selectedDispute.appointment && (
                    <div className="bg-red-50/50 p-4 rounded-xl border border-red-100 space-y-3 mb-4">
                      <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider">Linked Appointment</h4>
                      <div className="grid grid-cols-2 gap-y-2 text-xs text-slate-700">
                        <div>
                          <span className="font-semibold text-slate-500">Service:</span> {selectedDispute.appointment.title}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-500">Provider:</span> {selectedDispute.appointment.doctor_name || 'N/A'}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-500">Amount Paid:</span> ₹{selectedDispute.appointment.amount || 0}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-500">Payment Status:</span> 
                          <span className={`ml-1 font-bold ${
                            selectedDispute.appointment.payment_status === 'refunded' ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {selectedDispute.appointment.payment_status}
                          </span>
                        </div>
                        {selectedDispute.refund_status && selectedDispute.refund_status !== 'none' && (
                          <div className="col-span-2 mt-1 p-2 bg-white rounded border flex items-center justify-between">
                            <span className="font-semibold">Dispute Refund:</span>
                            <Badge variant={selectedDispute.refund_status === 'refunded' ? 'success' as any : 'destructive'}>
                              {selectedDispute.refund_status}
                            </Badge>
                          </div>
                        )}
                      </div>
                      
                      {selectedDispute.appointment.payment_status !== 'refunded' && selectedDispute.status !== 'resolved' && (
                        <div className="space-y-3 pt-2 border-t border-red-200">
                          <div>
                            <label className="text-xs font-semibold text-slate-500 block mb-1">Refund Amount (₹)</label>
                            <input 
                              type="number"
                              value={refundAmount}
                              onChange={(e) => setRefundAmount(e.target.value)}
                              className="w-full text-sm px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-100"
                              placeholder="Enter amount..."
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              disabled={refunding}
                              onClick={() => handleRefundAction('refund')}
                              className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                            >
                              Approve Refund
                            </button>
                            <button
                              disabled={refunding}
                              onClick={() => handleRefundAction('reject')}
                              className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                            >
                              Reject Refund
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Status</h4>
                    <select
                      value={disputeStatus}
                      onChange={(e) => setDisputeStatus(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
                    >
                      <option value="open">Open - Pending Review</option>
                      <option value="investigating">Investigating - Active</option>
                      <option value="resolved">Resolved - Issue Fixed</option>
                      <option value="dismissed">Dismissed - Invalid</option>
                    </select>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Admin Notes (Internal)</h4>
                    <textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add private notes regarding the investigation..."
                      rows={5}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none text-sm"
                    />
                  </div>

                  <button
                    onClick={handleUpdate}
                    className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-xl font-medium transition-all shadow-sm"
                  >
                    <Save className="w-5 h-5" />
                    Save Changes
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-gray-50 border border-gray-200 border-dashed rounded-3xl p-8 text-center sticky top-24"
              >
                <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-1">Select a Dispute</h3>
                <p className="text-sm text-gray-500">
                  Click on a dispute from the list to view details and manage its resolution status.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
