-- Fix family_doctors RLS policy for inserts
DROP POLICY IF EXISTS "Families can manage their doctor links" ON public.family_doctors;

CREATE POLICY "Families can read and delete their doctor links" ON public.family_doctors
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Families can insert doctor links" ON public.family_doctors
  FOR INSERT WITH CHECK (
    family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Families can update doctor links" ON public.family_doctors
  FOR UPDATE USING (
    family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Families can delete doctor links" ON public.family_doctors
  FOR DELETE USING (
    family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid())
  );
