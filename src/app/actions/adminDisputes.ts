'use server';

import { createClient } from '@/lib/supabase/server';

export async function getPlatformDisputes() {
  try {
    const supabase = await createClient();
    
    // Check if user is admin
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) throw new Error('Not authenticated');
    
    const { data: userData } = await supabase
      .from('users')
      .select('is_admin')
      .eq('id', authData.user.id)
      .single();
      
    if (!userData?.is_admin) throw new Error('Not authorized');

    const { data: disputes, error } = await supabase
      .from('platform_disputes')
      .select('*, reporter:reporter_id (email, raw_user_meta_data)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    return { success: true, data: disputes || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateDisputeStatus(disputeId: string, status: 'open' | 'investigating' | 'resolved' | 'dismissed', adminNotes: string) {
  try {
    const supabase = await createClient();
    
    // Check if user is admin
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) throw new Error('Not authenticated');
    
    const { data: userData } = await supabase
      .from('users')
      .select('is_admin')
      .eq('id', authData.user.id)
      .single();
      
    if (!userData?.is_admin) throw new Error('Not authorized');

    const { error } = await supabase
      .from('platform_disputes')
      .update({ 
        status, 
        admin_notes: adminNotes,
        updated_at: new Date().toISOString()
      })
      .eq('id', disputeId);

    if (error) throw error;
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
