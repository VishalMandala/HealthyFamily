-- Drop the existing policy
DROP POLICY IF EXISTS "Users can access family doctors" ON public.doctors;

-- Create a new policy that allows reading global doctors AND family doctors
CREATE POLICY "Users can read global and family doctors" ON public.doctors FOR SELECT USING (
  family_id IS NULL OR EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.doctors.family_id
      AND fm.user_id = auth.uid()
  )
);

-- Keep insert/update/delete restricted to family doctors
CREATE POLICY "Users can manage family doctors" ON public.doctors FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.doctors.family_id
      AND fm.user_id = auth.uid()
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.doctors.family_id
      AND fm.user_id = auth.uid()
  )
);
