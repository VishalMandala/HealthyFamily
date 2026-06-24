-- ==========================================
-- 0030_platform_hospitals.sql
-- Make family_id nullable in hospitals so platform admins can add global hospitals
-- ==========================================

ALTER TABLE public.hospitals ALTER COLUMN family_id DROP NOT NULL;

-- Update RLS to allow anyone (or admins) to see platform hospitals (where family_id IS NULL)
DROP POLICY IF EXISTS "Users can access family hospitals" ON public.hospitals;

CREATE POLICY "Users can access family hospitals or platform hospitals" ON public.hospitals FOR SELECT USING (
  family_id IS NULL OR EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.hospitals.family_id
      AND fm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert family hospitals" ON public.hospitals FOR INSERT WITH CHECK (
  family_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.hospitals.family_id
      AND fm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update family hospitals" ON public.hospitals FOR UPDATE USING (
  family_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.hospitals.family_id
      AND fm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete family hospitals" ON public.hospitals FOR DELETE USING (
  family_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.hospitals.family_id
      AND fm.user_id = auth.uid()
  )
);
