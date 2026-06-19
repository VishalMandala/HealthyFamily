-- ==========================================
-- 0020_strict_vault_rls.sql
-- Implement Strict RLS for Vault Storage
-- ==========================================

-- 1. Drop existing permissive placeholder policies
DROP POLICY IF EXISTS "Users can upload to vault_files" ON storage.objects;
DROP POLICY IF EXISTS "Users can view vault_files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own vault_files" ON storage.objects;

-- 2. Strict SELECT (Read) Policy
-- A user can read a file if they uploaded it OR if the file's root folder (profile_id) belongs to a family they are actively in.
CREATE POLICY "Strict read access to vault_files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'vault_files' AND (
    owner = auth.uid() OR
    (split_part(name, '/', 1)) IN (
      SELECT id::text FROM public.patient_profiles
      WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
      )
    )
  )
);

-- 3. Strict INSERT (Upload) Policy
-- A user can only upload files into a profile's folder if they are an active member of the family that owns that profile.
CREATE POLICY "Strict upload access to vault_files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vault_files' AND
  owner = auth.uid() AND
  (split_part(name, '/', 1)) IN (
    SELECT id::text FROM public.patient_profiles
    WHERE family_id IN (
      SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
    )
  )
);

-- 4. Strict DELETE Policy
-- A user can delete a file if they uploaded it OR if they are an Admin/Owner of the family that owns the profile.
CREATE POLICY "Strict delete access to vault_files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'vault_files' AND (
    owner = auth.uid() OR
    (split_part(name, '/', 1)) IN (
      SELECT pp.id::text 
      FROM public.patient_profiles pp
      JOIN public.family_members fm ON fm.family_id = pp.family_id
      WHERE fm.user_id = auth.uid() AND fm.status = 'active' AND fm.role IN ('admin', 'owner')
    )
  )
);

-- 5. Strict UPDATE Policy (for renaming/replacing)
-- Only the owner can replace their own uploaded files
CREATE POLICY "Strict update access to vault_files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'vault_files' AND owner = auth.uid()
);
