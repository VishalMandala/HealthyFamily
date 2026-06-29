'use client';

import React from 'react';
import { X, User, FileText, CheckCircle, Package, ArrowRight, Check } from 'lucide-react';

export default function OrderDetailDialog({ 
  order, 
  onClose, 
  onUpdateStatus 
}: { 
  order: any, 
  onClose: () => void,
  onUpdateStatus: (status: string) => void
}) {
  const getNextStatuses = (current: string) => {
    switch (current) {
      case 'sent_to_pharmacy': return ['processing'];
      case 'processing': return ['ready_for_pickup'];
      case 'ready_for_pickup': return ['completed'];
      default: return [];
    }
  };

  const nextStatuses = getNextStatuses(order.status);

  // Simple parser to extract Diagnosis and Medicines from notes
  // "Prescription from Dr. XYZ\nDiagnosis: ...\n\nMedicines:\n..."
  const parseNotes = (notes: string) => {
    if (!notes) return { diagnosis: 'Not provided', medicines: 'Not provided', raw: '' };
    
    const diagnosisMatch = notes.match(/Diagnosis:\s*(.+)/i);
    const medicinesMatch = notes.match(/Medicines:([\s\S]*)/i);
    
    return {
      diagnosis: diagnosisMatch ? diagnosisMatch[1].trim() : 'Not provided',
      medicines: medicinesMatch ? medicinesMatch[1].trim() : notes,
      raw: notes
    };
  };

  const parsed = parseNotes(order.pharmacist_notes);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Prescription Details</h3>
              <p className="text-sm text-gray-500">Order ID: {order.id.split('-')[0]}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full text-gray-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-xl">
              <div className="flex items-center text-blue-800 mb-2 font-medium">
                <User className="w-4 h-4 mr-2" />
                Patient Information
              </div>
              <p className="text-lg font-semibold text-gray-900">{order.patient_profiles?.name}</p>
              <div className="mt-2 text-sm text-gray-600 space-y-1">
                <p>Gender: <span className="capitalize">{order.patient_profiles?.gender || 'N/A'}</span></p>
                <p>DOB: {order.patient_profiles?.date_of_birth || 'N/A'}</p>
              </div>
            </div>

            <div className="bg-purple-50/50 border border-purple-100 p-4 rounded-xl">
              <div className="flex items-center text-purple-800 mb-2 font-medium">
                <FileText className="w-4 h-4 mr-2" />
                Prescribing Doctor
              </div>
              <p className="text-lg font-semibold text-gray-900">Dr. {order.doctors?.name || 'Unknown'}</p>
              <div className="mt-2 text-sm text-gray-600">
                <p>Diagnosis: <span className="font-medium text-gray-800">{parsed.diagnosis}</span></p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-md font-semibold text-gray-900 mb-3 border-b pb-2">Requested Medications</h4>
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <pre className="whitespace-pre-wrap font-sans text-gray-800 text-sm">
                {parsed.medicines}
              </pre>
            </div>
          </div>
          
          {/* Raw notes fallback if parsing fails */}
          {(!parsed.diagnosis || parsed.raw.length > parsed.medicines.length + 100) && (
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-gray-600 mb-2 uppercase tracking-wide">Full Doctor Notes</h4>
              <p className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg border border-gray-100 whitespace-pre-wrap">
                {parsed.raw}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <div>
            <span className="text-sm text-gray-500 mr-2">Current Status:</span>
            <span className="font-medium capitalize text-gray-900">{order.status.replace(/_/g, ' ')}</span>
          </div>
          
          <div className="flex space-x-3">
            {nextStatuses.map(status => (
              <button
                key={status}
                onClick={() => {
                  onUpdateStatus(status);
                  if (status === 'completed') onClose();
                }}
                className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-medium transition-all shadow-sm flex items-center"
              >
                {status === 'processing' && <Package className="w-4 h-4 mr-2" />}
                {status === 'ready_for_pickup' && <CheckCircle className="w-4 h-4 mr-2" />}
                {status === 'completed' && <Check className="w-4 h-4 mr-2" />}
                
                Mark as {status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                {status !== 'completed' && <ArrowRight className="w-4 h-4 ml-2" />}
              </button>
            ))}
            
            {nextStatuses.length === 0 && order.status !== 'completed' && (
              <button disabled className="px-5 py-2.5 bg-gray-300 text-gray-500 rounded-xl font-medium cursor-not-allowed">
                No Further Actions
              </button>
            )}
            
            {order.status === 'completed' && (
              <button disabled className="px-5 py-2.5 bg-green-100 text-green-700 rounded-xl font-medium flex items-center cursor-default border border-green-200">
                <CheckCircle className="w-4 h-4 mr-2" /> Order Completed
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
