'use server';

import { createClient } from '@/lib/supabase/server';

export async function getHospitalDepartments(hospitalId: string) {
  const supabase = await createClient();

  // Fetch all doctor hospital links to aggregate departments
  const { data, error } = await supabase
    .from('doctor_hospitals')
    .select(`
      department,
      doctor:doctors (
        id,
        name,
        avatar_url,
        specialization
      )
    `)
    .eq('hospital_id', hospitalId);

  if (error) {
    console.error('Error fetching hospital departments:', error);
    return [];
  }

  // Aggregate by department
  const departmentsMap = new Map<string, any>();

  data.forEach((link) => {
    const deptName = link.department || 'Unassigned';
    
    if (!departmentsMap.has(deptName)) {
      departmentsMap.set(deptName, {
        name: deptName,
        doctors: [],
        count: 0
      });
    }

    const dept = departmentsMap.get(deptName);
    if (link.doctor) {
      dept.doctors.push(link.doctor);
      dept.count += 1;
    }
  });

  // Convert map to array and sort alphabetically
  return Array.from(departmentsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
}
