-- Drop the existing policy to avoid conflicts
DROP POLICY IF EXISTS "Users can manage family doctors" ON public.doctors;

-- Families can manage doctors they have created (where family_id matches their active family)
CREATE POLICY "Users can manage family doctors" ON public.doctors
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.doctors.family_id
      AND fm.user_id = auth.uid()
      AND fm.status = 'active'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.doctors.family_id
      AND fm.user_id = auth.uid()
      AND fm.status = 'active'
  )
);
