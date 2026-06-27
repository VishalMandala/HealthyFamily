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

export async function getPlatformSettings() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('platform_settings')
    .select('*')
    .order('key', { ascending: true });

  if (error) {
    console.error('Error fetching settings:', error);
    throw new Error('Failed to fetch platform settings');
  }

  // Convert array to object for easier consumption
  const settingsObj: Record<string, any> = {};
  data?.forEach(setting => {
    settingsObj[setting.key] = setting.value;
  });

  return settingsObj;
}

export async function updatePlatformSetting(key: string, value: any) {
  const adminUser = await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('platform_settings')
    .upsert({ 
      key,
      value,
      updated_at: new Date().toISOString(),
      updated_by: adminUser.id
    }, { onConflict: 'key' });

  if (error) {
    console.error(`Error updating setting ${key}:`, error);
    throw new Error(`Failed to update setting: ${key}`);
  }

  // Log the change
  try {
    await supabaseAdmin.from('system_logs').insert({
      level: 'warning',
      service: 'settings',
      message: `Platform setting '${key}' updated by ${adminUser.id}`
    });
  } catch (e) {
    // Ignore log errors
  }

  revalidatePath('/admin/settings');
  return { success: true };
}
