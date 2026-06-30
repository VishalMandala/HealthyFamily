import { createClient } from '@/lib/supabase/server';
import { getHospitalDashboardData } from '@/app/actions/hospitalDashboard';
import HospitalDashboardClient from '@/components/hospital/HospitalDashboardClient';
import { redirect } from 'next/navigation';

export default async function HospitalDashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get hospital admin data
  const { data: adminData } = await supabase
    .from('hospital_admins')
    .select('*, hospital:hospitals(*)')
    .eq('auth_user_id', user.id)
    .single();

  if (!adminData) {
    redirect('/dashboard');
  }

  const hospital = adminData.hospital;
  const dashboardStats = await getHospitalDashboardData(adminData.hospital_id);

  return (
    <HospitalDashboardClient 
      stats={dashboardStats} 
      hospitalName={hospital?.name || 'Hospital'} 
      adminRole={adminData.role}
    />
  );
}

