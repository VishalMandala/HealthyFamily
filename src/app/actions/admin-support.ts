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

export async function getAllTickets() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('support_tickets')
    .select(`
      *,
      families (
        name
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching support tickets:', error);
    throw new Error('Failed to fetch support tickets');
  }

  return data;
}

export async function updateTicketStatus(ticketId: string, status: 'open' | 'in-progress' | 'resolved' | 'closed') {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('support_tickets')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', ticketId);

  if (error) {
    console.error('Error updating ticket status:', error);
    throw new Error('Failed to update ticket status');
  }

  revalidatePath('/admin/support');
  return { success: true };
}

export async function deleteTicket(ticketId: string) {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('support_tickets')
    .delete()
    .eq('id', ticketId);

  if (error) {
    console.error('Error deleting ticket:', error);
    throw new Error('Failed to delete ticket');
  }

  revalidatePath('/admin/support');
  return { success: true };
}
