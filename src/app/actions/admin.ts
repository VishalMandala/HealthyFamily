'use server';

import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

// Using the service role key to bypass RLS for administrative actions
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Validates that the current user is an admin.
 */
export async function verifyAdminAccess() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  // Check the is_admin flag in the public.users table
  const { data: userData, error } = await supabaseAdmin
    .from('users')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (error || !userData?.is_admin) {
    throw new Error('Unauthorized access');
  }

  return user;
}

export async function getPendingDoctors() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('doctors')
    .select('id, name, specialization, qualification, phone, email, city, state, medical_license_number, verification_status, verification_documents, created_at')
    .eq('verification_status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching pending doctors:', error);
    throw new Error('Failed to fetch pending doctors');
  }

  return data;
}

export async function verifyDoctor(doctorId: string, status: 'verified' | 'rejected') {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('doctors')
    .update({ verification_status: status })
    .eq('id', doctorId);

  if (error) {
    console.error(`Error updating doctor status to ${status}:`, error);
    throw new Error('Failed to update doctor verification status');
  }

  revalidatePath('/admin');
  revalidatePath('/doctors');
  return { success: true };
}

export async function getAllDoctors() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('doctors')
    .select('id, name, specialization, qualification, phone, email, city, state, medical_license_number, verification_status, verification_documents, created_at')
    .neq('verification_status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching all doctors:', error);
    throw new Error('Failed to fetch all doctors');
  }

  return data;
}

export async function getPendingPharmacies() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('pharmacies')
    .select('id, name, address, contact_number, verification_status, verification_documents, created_at')
    .eq('verification_status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching pending pharmacies:', error);
    throw new Error('Failed to fetch pending pharmacies');
  }

  return data;
}

export async function verifyPharmacy(pharmacyId: string, status: 'verified' | 'rejected') {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('pharmacies')
    .update({ 
      verification_status: status,
      is_active: status === 'verified'
    })
    .eq('id', pharmacyId);

  if (error) {
    console.error(`Error updating pharmacy status to ${status}:`, error);
    throw new Error('Failed to update pharmacy verification status');
  }

  revalidatePath('/admin');
  revalidatePath('/admin/providers');
  return { success: true };
}

export async function getAllPharmacies() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('pharmacies')
    .select('id, name, address, contact_number, verification_status, verification_documents, created_at')
    .neq('verification_status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching all pharmacies:', error);
    throw new Error('Failed to fetch all pharmacies');
  }

  return data;
}

export async function getDocumentUrl(path: string, bucket: 'doctor-documents' | 'pharmacy-documents' = 'doctor-documents') {
  await verifyAdminAccess();
  
  const { data, error } = await supabaseAdmin
    .storage
    .from(bucket)
    .createSignedUrl(path, 3600); // 1 hour expiry
    
  if (error) {
    console.error('Error generating signed URL:', error);
    throw new Error('Failed to generate document URL');
  }
  
  return data.signedUrl;
}

export async function getAllFamilies() {
  await verifyAdminAccess();

  // We fetch families along with the count of their members
  const { data, error } = await supabaseAdmin
    .from('families')
    .select(`
      id, 
      name, 
      created_at,
      family_members(count)
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching families:', error);
    throw new Error('Failed to fetch families');
  }

  return data.map((f: any) => ({
    ...f,
    member_count: f.family_members?.[0]?.count || 0
  }));
}

export async function getAllUsers() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, first_name, last_name, email, created_at, is_admin')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching users:', error);
    throw new Error('Failed to fetch users');
  }

  return data;
}

export async function getPlatformStats() {
  await verifyAdminAccess();

  // Parallelize count queries for performance
  const [
    usersReq,
    doctorsReq,
    appointmentsReq,
    monthAppointmentsReq,
    familiesReq,
    vaultReq,
    aiReq,
    medsReq
  ] = await Promise.all([
    supabaseAdmin.from('users').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('doctors').select('*', { count: 'exact', head: true }).eq('verification_status', 'verified'),
    supabaseAdmin.from('appointments').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('appointments').select('*', { count: 'exact', head: true }).gte('created_at', new Date(new Date().setDate(1)).toISOString()),
    supabaseAdmin.from('families').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('vault_documents').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('prescription_analyses').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('medications').select('*', { count: 'exact', head: true })
  ]);

  // Generate 30 days of growth data
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  // Fetch users created in last 30 days to compute timeseries
  const { data: recentUsers } = await supabaseAdmin
    .from('users')
    .select('created_at')
    .gte('created_at', thirtyDaysAgo.toISOString());

  // Group by day
  const growthMap = new Map<string, number>();
  
  // Pre-fill last 30 days with 0
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    growthMap.set(dateStr, 0);
  }

  // Populate actual data
  if (recentUsers) {
    recentUsers.forEach(user => {
      const d = new Date(user.created_at);
      const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (growthMap.has(dateStr)) {
        growthMap.set(dateStr, growthMap.get(dateStr)! + 1);
      }
    });
  }

  const userGrowth = Array.from(growthMap.entries()).map(([date, newUsers]) => ({
    date,
    newUsers
  }));

  // Fetch recent logs for Activity Feed
  const { data: recentLogs } = await supabaseAdmin
    .from('system_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  return {
    totalUsers: usersReq.count || 0,
    totalVerifiedDoctors: doctorsReq.count || 0,
    totalAppointments: appointmentsReq.count || 0,
    appointmentsThisMonth: monthAppointmentsReq.count || 0,
    totalFamilies: familiesReq.count || 0,
    totalVaultDocuments: vaultReq.count || 0,
    totalAIAnalyses: aiReq.count || 0,
    totalMedications: medsReq.count || 0,
    userGrowth,
    recentLogs: recentLogs || [],
  };
}

export async function toggleUserAdminStatus(userId: string, isAdmin: boolean) {
  const adminUser = await verifyAdminAccess();
  
  // Prevent self-demotion
  if (adminUser.id === userId && !isAdmin) {
    throw new Error('You cannot revoke your own admin privileges.');
  }

  const { error } = await supabaseAdmin
    .from('users')
    .update({ is_admin: isAdmin })
    .eq('id', userId);

  if (error) {
    console.error('Error updating user admin status:', error);
    throw new Error('Failed to update admin status');
  }

  // Create a log entry for this action
  try {
    await supabaseAdmin.from('system_logs').insert({
      level: 'warning',
      service: 'rbac',
      message: `Admin privileges ${isAdmin ? 'granted to' : 'revoked from'} user ${userId} by ${adminUser.id}`
    });
  } catch (e) {
    // Ignore log errors
  }

  revalidatePath('/admin/users');
  return { success: true };
}
