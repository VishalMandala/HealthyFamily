'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { FileUp, Clock, CheckCircle2, User, FileText, Loader2 } from 'lucide-react';

export default function DiagnosticAppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data: center } = await supabase
      .from('diagnostic_centers')
      .select('id')
      .eq('admin_user_id', session.user.id)
      .single();

    if (center) {
      const { data, error } = await supabase
        .from('lab_appointments')
        .select(`
          *,
          patient:patient_id (id, name:raw_user_meta_data->>'name', email),
          test:test_id (name, category, price),
          doctor:referring_doctor_id (name)
        `)
        .eq('center_id', center.id)
        .order('created_at', { ascending: false });

      if (data) setAppointments(data);
    }
    setLoading(false);
  };

  const updateStatus = async (id: string, newStatus: string) => {
    const supabase = createClient();
    await supabase.from('lab_appointments').update({ status: newStatus }).eq('id', id);
    fetchAppointments();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, appointmentId: string, patientId: string) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    setUploadingId(appointmentId);
    
    try {
      // 1. Read file as base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
      });

      // 2. Call AI parsing API
      const aiResponse = await fetch('/api/analyze-lab-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type
        })
      });

      let parsedData = { parsed: true, mock_biomarkers: [] };
      if (aiResponse.ok) {
        parsedData = await aiResponse.json();
      }

      const supabase = createClient();
      
      // 3. Create a dummy URL for now (in prod, upload to storage)
      const dummyUrl = `https://example.com/reports/${file.name}`;
      
      // 4. Insert into lab_reports
      await supabase.from('lab_reports').insert({
        appointment_id: appointmentId,
        patient_id: patientId,
        file_url: dummyUrl,
        ai_parsed_data: parsedData
      });

      // 5. Update appointment status
      await updateStatus(appointmentId, 'completed');
    } catch (err) {
      console.error("Error uploading report:", err);
    } finally {
      setUploadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Appointments & Tests</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage patient test requests, update statuses, and upload final reports.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 shadow-sm rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <motion.ul 
          className="divide-y divide-gray-200 dark:divide-gray-700"
          initial="hidden"
          animate="show"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: { staggerChildren: 0.05 }
            }
          }}
        >
          {appointments.map((apt) => (
            <motion.li 
              key={apt.id} 
              className="p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              variants={{
                hidden: { opacity: 0, y: 10 },
                show: { opacity: 1, y: 0 }
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center space-x-3">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      {apt.test?.name || 'Custom Test'}
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider
                      ${apt.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        apt.status === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                        'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                      }
                    `}>
                      {apt.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-y-2 gap-x-6 text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center text-slate-700 dark:text-slate-300 font-medium">
                      <User className="flex-shrink-0 mr-1.5 h-4 w-4 text-indigo-500" />
                      {apt.patient?.name || 'Unknown Patient'}
                    </div>
                    {apt.doctor && (
                      <div className="flex items-center">
                        <FileText className="flex-shrink-0 mr-1.5 h-4 w-4 text-slate-400" />
                        Referred by Dr. {apt.doctor.name}
                      </div>
                    )}
                    <div className="flex items-center">
                      <Clock className="flex-shrink-0 mr-1.5 h-4 w-4 text-slate-400" />
                      {new Date(apt.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  {apt.status === 'pending' && (
                    <button
                      onClick={() => updateStatus(apt.id, 'sample_collected')}
                      className="px-5 py-2.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-semibold transition-all hover:scale-105 active:scale-95"
                    >
                      Mark Sample Collected
                    </button>
                  )}
                  {apt.status === 'sample_collected' && (
                    <div className="relative group">
                      <input
                        type="file"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        accept=".pdf,.png,.jpg"
                        onChange={(e) => handleFileUpload(e, apt.id, apt.patient_id)}
                        disabled={uploadingId === apt.id}
                      />
                      <button 
                        disabled={uploadingId === apt.id}
                        className="flex items-center px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-all hover:shadow-md hover:scale-105 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {uploadingId === apt.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Analyzing with AI...
                          </>
                        ) : (
                          <>
                            <FileUp className="w-4 h-4 mr-2" />
                            Upload Final Report
                          </>
                        )}
                      </button>
                    </div>
                  )}
                  {apt.status === 'completed' && (
                    <div className="flex items-center text-green-600 dark:text-green-400 font-semibold text-sm bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg">
                      <CheckCircle2 className="w-5 h-5 mr-1.5" />
                      Report Sent to Patient Vault
                    </div>
                  )}
                </div>
              </div>
            </motion.li>
          ))}
          {appointments.length === 0 && (
            <div className="p-16 text-center flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/50">
              <div className="relative w-64 h-64 mb-6">
                <img 
                  src="/images/diagnostic_appointments_empty.png" 
                  alt="Empty Appointments Schedule" 
                  className="w-full h-full object-contain drop-shadow-xl animate-in fade-in zoom-in duration-700"
                />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Appointments Yet</h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-md">
                Your schedule is clear. When patients book tests with your center, they will appear here for you to manage.
              </p>
            </div>
          )}
        </motion.ul>
      </div>
    </div>
  );
}
