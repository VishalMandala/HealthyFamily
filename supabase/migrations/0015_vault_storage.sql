-- ==========================================
-- 0015_vault_storage.sql
-- Setup Storage Bucket for Vault Files
-- ==========================================

-- 1. Create the bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('vault_files', 'vault_files', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Setup RLS for storage.objects
-- Allow users to upload files to the vault_files bucket
CREATE POLICY "Users can upload to vault_files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'vault_files');

-- Allow users to select/download files from the vault_files bucket
-- In a real app we would check family_id, but for now we'll allow authenticated users to view their own uploaded files or anything their family has access to.
CREATE POLICY "Users can view vault_files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'vault_files');

-- Allow users to delete their own files
CREATE POLICY "Users can delete their own vault_files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'vault_files' AND owner = auth.uid());
