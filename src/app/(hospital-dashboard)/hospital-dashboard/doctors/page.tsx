import { createClient } from '@/lib/supabase/server';
import { getHospitalDoctors } from '@/app/actions/hospitalDoctors';
import DoctorsRosterClient from '@/components/hospital/DoctorsRosterClient';

export default async function HospitalDoctorsPage() {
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

  const doctorsList = await getHospitalDoctors(adminData.hospital_id);

  return (
    <DoctorsRosterClient 
      doctorsList={doctorsList} 
      hospitalId={adminData.hospital_id} 
    />
  );
}

