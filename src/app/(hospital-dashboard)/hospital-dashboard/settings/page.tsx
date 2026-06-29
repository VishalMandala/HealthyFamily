import { createClient } from '@/lib/supabase/server';
import { getHospitalProfile } from '@/app/actions/hospitalSettings';
import HospitalSettingsForm from '@/components/hospital/HospitalSettingsForm';

export default async function HospitalSettingsPage() {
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

  const hospital = await getHospitalProfile(adminData.hospital_id);

  if (!hospital) {
    return <div>Error loading hospital profile.</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Hospital Settings</h2>
        <p className="text-muted-foreground">
          Update the profile, address, and facility information for your institution.
        </p>
      </div>

      <HospitalSettingsForm hospital={hospital} />
    </div>
  );
}
