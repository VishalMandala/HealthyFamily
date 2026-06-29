import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Calendar, Activity, Building } from 'lucide-react';
import Image from 'next/image';

export default async function HospitalDashboardPage() {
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

  // Get basic stats for the hospital
  const [doctorsCount, appointmentsCount] = await Promise.all([
    supabase
      .from('doctor_hospitals')
      .select('*', { count: 'exact', head: true })
      .eq('hospital_id', adminData.hospital_id),
    
    // Assuming appointments can be joined or linked via doctor_hospitals eventually
    // For now, we'll just mock the appointments count
    Promise.resolve({ count: 124 })
  ]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border bg-primary/5 p-6 lg:p-8 shadow-sm mb-2">
        <Image
          src="/images/banner_hospital_admin.png"
          alt="Hospital Dashboard"
          fill
          className="object-cover object-right opacity-40"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent pointer-events-none" />
        
        <div className="relative z-10 max-w-lg">
          <h2 className="text-3xl font-bold tracking-tight text-foreground drop-shadow-sm">Institution Dashboard</h2>
          <p className="text-muted-foreground mt-2 font-medium drop-shadow-sm">
            Overview of your hospital's performance and active staff.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Doctors
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{doctorsCount.count || 0}</div>
            <p className="text-xs text-muted-foreground">
              Affiliated medical professionals
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Episodes of Care
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">45</div>
            <p className="text-xs text-muted-foreground">
              Patients currently admitted/tracked
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Appointments Today
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointmentsCount.count || 0}</div>
            <p className="text-xs text-muted-foreground">
              Across all departments
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Child Branches
            </CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2</div>
            <p className="text-xs text-muted-foreground">
              Connected clinics/pharmacies
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
