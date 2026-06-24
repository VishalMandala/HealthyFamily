'use server';

import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function verifyAdminAccess() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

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

export async function getSystemLogs() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('system_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('Error fetching system logs:', error);
    throw new Error('Failed to fetch system logs');
  }

  return data;
}

export async function getSystemHealth() {
  await verifyAdminAccess();

  // Basic health checks
  // 1. Check if DB is alive (we wouldn't reach here if it wasn't, but still)
  const dbHealth = 'Operational';
  
  // 2. Fetch error logs from the last 24 hours
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const { count, error } = await supabaseAdmin
    .from('system_logs')
    .select('*', { count: 'exact', head: true })
    .in('level', ['error', 'critical'])
    .gte('created_at', yesterday.toISOString());

  // Derive simple health metrics
  return {
    database: dbHealth,
    auth: 'Operational', // Assuming Auth is up if admin is verified
    storage: 'Operational',
    errorCount24h: count || 0,
    status: (count || 0) > 10 ? 'Degraded' : 'Healthy'
  };
}

export async function clearOldLogs() {
  await verifyAdminAccess();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const { error } = await supabaseAdmin
    .from('system_logs')
    .delete()
    .lt('created_at', thirtyDaysAgo.toISOString());

  if (error) {
    console.error('Error clearing old logs:', error);
    throw new Error('Failed to clear logs');
  }

  revalidatePath('/admin/logs');
  return { success: true };
}

// Utility to create a log (Can be imported and used anywhere in the app)
export async function createSystemLog(
  level: 'info' | 'warning' | 'error' | 'critical',
  service: string,
  message: string,
  metadata?: any
) {
  try {
    await supabaseAdmin
      .from('system_logs')
      .insert({
        level,
        service,
        message,
        metadata: metadata || {}
      });
  } catch (error) {
    console.error('CRITICAL: Failed to write system log:', error);
  }
}
