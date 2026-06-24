-- Drop the recursively defined SELECT policy
DROP POLICY IF EXISTS "Users can read family members" ON public.family_members;

-- Replace it with a non-recursive version
-- A user can read a family member record if:
-- 1. It is their own record (user_id = auth.uid())
-- OR 2. They belong to the same family (family_id matches one of their family_ids)
CREATE POLICY "Users can read family members" ON public.family_members FOR SELECT
  USING (
    user_id = auth.uid() 
    OR 
    family_id IN (
      SELECT fm.family_id 
      FROM public.family_members fm 
      WHERE fm.user_id = auth.uid()
    )
  );
