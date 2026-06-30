import { createClient } from '@/lib/supabase/server';
import { getHospitalDepartments } from '@/app/actions/hospitalDepartments';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';

export default async function HospitalDepartmentsPage() {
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

  const departments = await getHospitalDepartments(adminData.hospital_id);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Departments</h2>
        <p className="text-muted-foreground">
          View and manage the clinical departments in your institution.
        </p>
      </div>

      {departments.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-8 text-center border-dashed border-2 shadow-none">
          <div className="relative w-64 h-48 rounded-xl overflow-hidden mb-6">
            <img 
              src="/images/hospital_departments_empty.png" 
              alt="Empty Departments" 
              className="object-cover w-full h-full opacity-90"
            />
          </div>
          <h3 className="text-xl font-semibold text-foreground">No Active Departments</h3>
          <p className="text-muted-foreground max-w-md mt-2 text-sm">
            Departments are created automatically when you assign doctors to them in the Roster. Head over to the Doctors Roster to start adding your staff!
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <Card key={dept.name} className="flex flex-col">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{dept.name}</CardTitle>
                  <Badge variant="secondary">{dept.count} Staff</Badge>
                </div>
                <CardDescription>
                  Medical professionals assigned to this unit.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="flex flex-wrap gap-2 mt-2">
                  {dept.doctors.slice(0, 5).map((doctor: any) => (
                    <Avatar key={doctor.id} className="h-8 w-8 border-2 border-background" title={doctor.name}>
                      <AvatarImage src={doctor.avatar_url || ''} alt={doctor.name} />
                      <AvatarFallback className="text-xs">{doctor.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  ))}
                  {dept.doctors.length > 5 && (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium text-muted-foreground">
                      +{dept.doctors.length - 5}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
