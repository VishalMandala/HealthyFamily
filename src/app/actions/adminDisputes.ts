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
      .select('*, reporter:reporter_id (email, raw_user_meta_data), appointment:appointment_id (*)')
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

export async function resolveRefundDispute(
  disputeId: string, 
  action: 'refund' | 'reject', 
  refundAmount: number, 
  adminNotes: string
) {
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

    // 1. Get the dispute details to verify appointment
    const { data: dispute, error: fetchError } = await supabase
      .from('platform_disputes')
      .select('appointment_id')
      .eq('id', disputeId)
      .single();

    if (fetchError || !dispute) throw new Error('Dispute not found');

    if (action === 'refund') {
      // 2. If appointment exists, update its payment status
      if (dispute.appointment_id) {
        const { error: apptError } = await supabase
          .from('appointments')
          .update({ payment_status: 'refunded' })
          .eq('id', dispute.appointment_id);

        if (apptError) throw new Error(`Failed to update appointment: ${apptError.message}`);
      }

      // 3. Update the dispute fields
      const { error: disputeError } = await supabase
        .from('platform_disputes')
        .update({
          status: 'resolved',
          refund_status: 'refunded',
          refund_amount: refundAmount,
          admin_notes: adminNotes,
          updated_at: new Date().toISOString()
        })
        .eq('id', disputeId);

      if (disputeError) throw disputeError;
    } else {
      // Reject refund
      const { error: disputeError } = await supabase
        .from('platform_disputes')
        .update({
          status: 'dismissed',
          refund_status: 'rejected',
          admin_notes: adminNotes,
          updated_at: new Date().toISOString()
        })
        .eq('id', disputeId);

      if (disputeError) throw disputeError;
    }

    // 4. Log the resolution to system_logs
    await supabase.from('system_logs').insert({
      level: 'info',
      service: 'disputes',
      message: `Dispute ${disputeId} resolved with action '${action}'. Refund amount: ${refundAmount} by Admin ${authData.user.id}`
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error resolving dispute refund:', error);
    return { success: false, error: error.message };
  }
}

