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

export async function getAllContent() {
  await verifyAdminAccess();

  const { data, error } = await supabaseAdmin
    .from('content_articles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching content:', error);
    throw new Error('Failed to fetch content');
  }

  return data;
}

export async function createContent(formData: FormData) {
  const user = await verifyAdminAccess();

  const title = formData.get('title') as string;
  const category = formData.get('category') as string;
  const content = formData.get('content') as string;
  const status = formData.get('status') as string;

  // Generate a simple slug
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);

  const { error } = await supabaseAdmin
    .from('content_articles')
    .insert({
      title,
      slug,
      category,
      content,
      status,
      author_id: user.id
    });

  if (error) {
    console.error('Error creating content:', error);
    throw new Error('Failed to create content');
  }

  revalidatePath('/admin/content');
  return { success: true };
}

export async function updateContentStatus(id: string, status: 'draft' | 'published' | 'archived') {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('content_articles')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Error updating content status:', error);
    throw new Error('Failed to update content status');
  }

  revalidatePath('/admin/content');
  return { success: true };
}

export async function deleteContent(id: string) {
  await verifyAdminAccess();

  const { error } = await supabaseAdmin
    .from('content_articles')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting content:', error);
    throw new Error('Failed to delete content');
  }

  revalidatePath('/admin/content');
  return { success: true };
}
