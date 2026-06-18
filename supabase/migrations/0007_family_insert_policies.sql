-- Allow any authenticated user to create a family
CREATE POLICY "Users can create families" ON public.families 
  FOR INSERT 
  WITH CHECK (auth.uid() IS NOT NULL);

-- Allow any authenticated user to join a family (as long as they provide the right family_id)
-- Note: In a real app you might want to protect this with an invite code check, but for MVP
-- allowing the creator to insert themselves is required.
CREATE POLICY "Users can insert themselves into family_members" ON public.family_members 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Also allow existing admins to invite new members
CREATE POLICY "Admins can insert new family_members" ON public.family_members 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.family_members 
      WHERE family_id = public.family_members.family_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'admin')
    )
  );
