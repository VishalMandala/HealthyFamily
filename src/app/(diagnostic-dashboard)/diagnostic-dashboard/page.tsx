'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, TestTube, FileCheck2, Clock } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function DiagnosticDashboardOverview() {
  const [stats, setStats] = useState({
    pendingAppointments: 0,
    testsCompleted: 0,
    activeTests: 0,
    totalPatients: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) return;

      const { data: center } = await supabase
        .from('diagnostic_centers')
        .select('id')
        .eq('admin_user_id', session.user.id)
        .single();

      if (center) {
        // Fetch stats (placeholder for actual aggregate queries)
        const { count: pendingCount } = await supabase
          .from('lab_appointments')
          .select('id', { count: 'exact' })
          .eq('center_id', center.id)
          .eq('status', 'pending');

        const { count: completedCount } = await supabase
          .from('lab_appointments')
          .select('id', { count: 'exact' })
          .eq('center_id', center.id)
          .eq('status', 'completed');
          
        setStats({
          pendingAppointments: pendingCount || 0,
          testsCompleted: completedCount || 0,
          activeTests: (pendingCount || 0) + 12, // Dummy active tests
          totalPatients: 145
        });
      }
      
      setLoading(false);
    };

    fetchStats();
  }, []);

  const statCards = [
    { name: 'Pending Appointments', value: stats.pendingAppointments, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-900/30' },
    { name: 'Tests Completed', value: stats.testsCompleted, icon: FileCheck2, color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900/30' },
    { name: 'Active Lab Tests', value: stats.activeTests, icon: TestTube, color: 'text-indigo-600', bg: 'bg-indigo-100 dark:bg-indigo-900/30' },
    { name: 'Total Patients', value: stats.totalPatients, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  ];

  if (loading) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="relative overflow-hidden rounded-3xl border bg-slate-900 shadow-xl mb-4">
        <div className="absolute inset-0">
          <img 
            src="/images/diagnostic-hero.png" 
            alt="Diagnostic Dashboard" 
            className="w-full h-full object-cover opacity-60 mix-blend-overlay"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-transparent pointer-events-none" />
        
        <div className="relative z-10 p-8 lg:p-12 max-w-2xl">
          <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/20 mb-4">
            Diagnostic Center Portal
          </div>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-3 drop-shadow-md">
            Operational Overview
          </h2>
          <p className="text-slate-300 text-lg font-medium drop-shadow-sm max-w-xl">
            Manage your incoming test appointments, monitor lab queues, and upload digital reports.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 transition-all hover:shadow-md group"
          >
            <div className="flex items-center">
              <div className={`p-3 rounded-xl ${stat.bg} group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-slate-400">{stat.name}</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6 mt-8">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col min-h-[400px]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Appointments</h2>
              <p className="text-sm text-gray-500 dark:text-slate-400">Latest test requests from patients.</p>
            </div>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          
          <div className="flex-1 overflow-auto pr-2">
            <div className="space-y-4 mt-2">
              {[
                { time: '10 mins ago', name: 'Comprehensive Health Panel', patient: 'Michael T.', status: 'Pending', icon: TestTube, color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/30' },
                { time: '1 hour ago', name: 'Lipid Profile', patient: 'Sarah J.', status: 'Sample Collected', icon: Users, color: 'text-indigo-500', bg: 'bg-indigo-100 dark:bg-indigo-900/30' },
                { time: '2 hours ago', name: 'HbA1c', patient: 'David R.', status: 'Processing', icon: Clock, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30' },
                { time: '3 hours ago', name: 'Vitamin D3', patient: 'Emma W.', status: 'Completed', icon: FileCheck2, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
              ].map((item, i) => (
                <div key={i} className="flex items-start justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                  <div className="flex gap-4">
                    <div className={`mt-0.5 w-10 h-10 rounded-full flex items-center justify-center ${item.color} ${item.bg} group-hover:scale-110 transition-transform duration-200`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold leading-none text-foreground">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Patient: <span className="font-medium text-slate-700 dark:text-slate-300">{item.patient}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <p className={`text-xs font-bold px-2 py-1 rounded-full inline-block ${item.bg} ${item.color}`}>
                      {item.status}
                    </p>
                    <p className="text-xs text-muted-foreground/80 block">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col min-h-[400px]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Reports</h2>
              <p className="text-sm text-gray-500 dark:text-slate-400">Latest processed results.</p>
            </div>
            <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          
          <div className="flex-1 overflow-auto pr-2">
            <div className="space-y-4 mt-2">
               {[
                { time: '3 hours ago', name: 'Complete Blood Count', patient: 'Emma W.', icon: FileCheck2, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
                { time: 'Yesterday', name: 'Thyroid Panel', patient: 'John D.', icon: FileCheck2, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
                { time: 'Yesterday', name: 'Liver Function Test', patient: 'Alice P.', icon: FileCheck2, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-4 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                  <div className={`mt-0.5 w-10 h-10 rounded-full flex items-center justify-center ${item.color} ${item.bg} group-hover:scale-110 transition-transform duration-200`}>
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-none text-foreground">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.patient} • <span className="text-green-600 dark:text-green-400 font-medium">Completed</span>
                    </p>
                    <p className="text-xs text-muted-foreground/80">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
