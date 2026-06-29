import { createClient } from '@/lib/supabase/server';
import { getHospitalDoctors } from '@/app/actions/hospitalDoctors';
import AddDoctorModal from '@/components/hospital/AddDoctorModal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Doctors Roster</h2>
          <p className="text-muted-foreground">
            Manage the medical professionals affiliated with your institution.
          </p>
        </div>
        <AddDoctorModal hospitalId={adminData.hospital_id} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Affiliated Staff</CardTitle>
          <CardDescription>
            A list of all doctors currently credentialed and active in this hospital.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Added On</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctorsList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                    No doctors have been added to your roster yet.
                  </TableCell>
                </TableRow>
              ) : (
                doctorsList.map((link) => {
                  const doctorInfo = Array.isArray(link.doctor) ? link.doctor[0] : link.doctor;
                  const doctor = doctorInfo as any;
                  if (!doctor) return null; // Shouldn't happen based on our join
                  
                  return (
                    <TableRow key={link.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={doctor.avatar_url || ''} alt={doctor.name} />
                            <AvatarFallback>{doctor.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-medium">{doctor.name}</span>
                            <span className="text-xs text-muted-foreground">{doctor.email}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{doctor.specialization}</TableCell>
                      <TableCell>
                        {link.department ? (
                          <Badge variant="outline">{link.department}</Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                          Active
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-sm">
                        {new Date(link.created_at).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
