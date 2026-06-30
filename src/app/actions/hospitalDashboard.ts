'use server';

import { createClient } from '@/lib/supabase/server';

export async function getHospitalDashboardData(hospitalId: string) {
  const supabase = await createClient();

  // 1. Get doctors list
  const { data: doctorHospitals, error: docError } = await supabase
    .from('doctor_hospitals')
    .select(`
      doctor_id,
      department,
      created_at,
      doctor:doctors (
        id,
        name,
        specialization,
        avatar_url
      )
    `)
    .eq('hospital_id', hospitalId);

  if (docError) {
    console.error('Error fetching dashboard doctors:', docError);
  }

  const doctors = doctorHospitals || [];
  const doctorIds = doctors.map(d => d.doctor_id);

  // 2. Fetch appointments for those doctors to compute stats and revenue
  let appointments: any[] = [];
  if (doctorIds.length > 0) {
    const { data: apptData, error: apptError } = await supabase
      .from('appointments')
      .select('id, amount, payment_status, date_time, created_at, doctor_id, title')
      .in('doctor_id', doctorIds);
    
    if (apptError) {
      console.error('Error fetching dashboard appointments:', apptError);
    } else {
      appointments = apptData || [];
    }
  }

  // 3. Fetch Care Episodes
  const { data: episodes, error: epError } = await supabase
    .from('care_episodes')
    .select('id, status, admitted_at, notes, profile_id')
    .eq('hospital_id', hospitalId);

  if (epError) {
    console.error('Error fetching dashboard episodes:', epError);
  }
  
  const careEpisodes = episodes || [];
  const activeEpisodesCount = careEpisodes.filter(e => e.status === 'active').length;

  // 4. Calculate Financial Metrics
  let totalRevenue = 0;
  let pendingRevenue = 0;
  let completedCount = 0;

  appointments.forEach(appt => {
    const amount = Number(appt.amount) || 0;
    if (appt.payment_status === 'completed' || appt.payment_status === 'paid') {
      totalRevenue += amount;
      completedCount++;
    } else if (appt.payment_status === 'pending') {
      pendingRevenue += amount;
    }
  });

  const avgAppointmentValue = completedCount > 0 ? Math.round(totalRevenue / completedCount) : 0;

  // 5. Historical Revenue (Past 6 Months)
  const revenueHistoryMap: Record<string, number> = {};
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  // Initialize past 6 months
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    revenueHistoryMap[key] = 0;
  }

  appointments.forEach(appt => {
    if (appt.payment_status === 'completed' || appt.payment_status === 'paid') {
      const date = new Date(appt.date_time);
      const key = `${monthNames[date.getMonth()]} ${date.getFullYear().toString().slice(-2)}`;
      if (key in revenueHistoryMap) {
        revenueHistoryMap[key] += Number(appt.amount) || 0;
      }
    }
  });

  const revenueHistory = Object.entries(revenueHistoryMap).map(([month, revenue]) => ({
    month,
    revenue
  }));

  // 6. Department metrics and load distribution
  const departmentCount: Record<string, number> = {};
  const departmentDoctors: Record<string, number> = {};
  
  // Count doctors per department
  doctors.forEach(d => {
    const dept = d.department || 'General Medicine';
    departmentDoctors[dept] = (departmentDoctors[dept] || 0) + 1;
  });

  // Count appointments per department
  appointments.forEach(appt => {
    const doctorLink = doctors.find(d => d.doctor_id === appt.doctor_id);
    const dept = doctorLink?.department || 'General Medicine';
    departmentCount[dept] = (departmentCount[dept] || 0) + 1;
  });

  const departmentLoad = Object.keys(departmentDoctors).map(dept => {
    const apptsInDept = departmentCount[dept] || 0;
    const totalAppts = appointments.length || 1;
    const loadPercent = Math.round((apptsInDept / totalAppts) * 100) || 10;

    return {
      name: dept,
      value: Math.min(loadPercent, 100)
    };
  });

  // 7. Recent Activity (dynamic timeline)
  const activities: any[] = [];

  // Add doctor added events
  doctors.forEach(d => {
    const doctorObj = Array.isArray(d.doctor) ? d.doctor[0] : d.doctor;
    if (doctorObj) {
      activities.push({
        date: new Date(d.created_at),
        title: 'New Specialist Affiliated',
        desc: `${doctorObj.name} added to ${d.department || 'General Medicine'}.`,
        type: 'doctor'
      });
    }
  });

  // Add care episodes events
  careEpisodes.forEach(ep => {
    activities.push({
      date: new Date(ep.admitted_at),
      title: ep.status === 'active' ? 'New Care Episode Active' : 'Care Episode Discharged',
      desc: ep.status === 'active' 
        ? `Patient admitted to care episode. Notes: ${ep.notes || 'None'}` 
        : `Patient discharged from active care episode.`,
      type: 'episode'
    });
  });

  // Add booked appointments
  appointments.slice(0, 10).forEach(appt => {
    const doctorLink = doctors.find(d => d.doctor_id === appt.doctor_id);
    const doctorObj = doctorLink ? (Array.isArray(doctorLink.doctor) ? doctorLink.doctor[0] : doctorLink.doctor) : null;
    const docName = doctorObj ? doctorObj.name : 'Doctor';

    activities.push({
      date: new Date(appt.created_at),
      title: 'Appointment Booked',
      desc: `Consultation booked with ${docName} for: "${appt.title}".`,
      type: 'appointment'
    });
  });

  // Sort activities chronologically (newest first)
  const sortedActivities = activities
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 5)
    .map(act => {
      const diffMs = new Date().getTime() - act.date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      let timeStr = 'Just now';
      if (diffDays > 0) {
        timeStr = diffDays === 1 ? 'Yesterday' : `${diffDays} days ago`;
      } else if (diffHours > 0) {
        timeStr = diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
      } else if (diffMins > 0) {
        timeStr = diffMins === 1 ? '1 minute ago' : `${diffMins} minutes ago`;
      }

      return {
        time: timeStr,
        title: act.title,
        desc: act.desc,
        type: act.type
      };
    });

  // Fallbacks if no real activity yet
  if (sortedActivities.length === 0) {
    sortedActivities.push({
      time: 'Just now',
      title: 'Dashboard Online',
      desc: 'Institutional B2B dashboard is fully functional.',
      type: 'system'
    });
  }

  return {
    doctorsCount: doctors.length,
    appointmentsCount: appointments.length,
    activeEpisodesCount,
    totalRevenue,
    pendingRevenue,
    avgAppointmentValue,
    revenueHistory,
    departmentLoad: departmentLoad.slice(0, 5),
    recentActivity: sortedActivities
  };
}
