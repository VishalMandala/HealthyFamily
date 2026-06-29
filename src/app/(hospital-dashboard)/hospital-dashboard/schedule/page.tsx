import { createClient } from '@/lib/supabase/server';
import { getHospitalAppointments, getHospitalFilterOptions } from '@/app/actions/hospitalSchedule';
import { MasterScheduleClient } from '@/components/hospital/MasterScheduleClient';

// Next.js 15 sets searchParams as a Promise, 14 as an object. We'll use any to ensure cross-compatibility in our setup.
export default async function HospitalMasterSchedulePage(props: any) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  // Get hospital admin data
  const { data: adminData } = await supabase
    .from('hospital_admins')
    .select('hospital_id')
    .eq('auth_user_id', user.id)
    .single();

  if (!adminData) return null;

  // Await searchParams for Next.js 15 compatibility, safely falling back for 14.
  const searchParams = await props.searchParams;

  const appointments = await getHospitalAppointments(adminData.hospital_id, searchParams);
  const filterOptions = await getHospitalFilterOptions(adminData.hospital_id);

  return (
    <MasterScheduleClient 
      appointments={appointments} 
      filterOptions={filterOptions} 
    />
  );
}
