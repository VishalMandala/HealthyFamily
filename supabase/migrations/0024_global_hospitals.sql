-- ==========================================
-- 0024_global_hospitals.sql
-- Allow platform-wide hospitals (no family_id required)
-- ==========================================

-- Drop the NOT NULL constraint on family_id
ALTER TABLE public.hospitals ALTER COLUMN family_id DROP NOT NULL;

-- Update RLS policies to allow reading global hospitals
-- Currently: "Users can access family hospitals" -> Using EXISTS(family_members...)
-- We should allow reading hospitals where family_id is NULL (global hospitals)
DROP POLICY IF EXISTS "Users can access family hospitals" ON public.hospitals;

CREATE POLICY "Users can access family hospitals or global hospitals" ON public.hospitals FOR SELECT USING (
  family_id IS NULL OR 
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.hospitals.family_id
      AND fm.user_id = auth.uid()
  )
);

-- Admin can manage all hospitals via bypass RLS or service role, so no INSERT/UPDATE/DELETE policies needed for global hospitals for regular users.
