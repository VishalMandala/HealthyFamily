-- Drop existing recursive policies on family_members
DROP POLICY IF EXISTS "Users can read family members" ON public.family_members;
DROP POLICY IF EXISTS "Admins can insert new family_members" ON public.family_members;

-- 1. Create a SECURITY DEFINER function to get the current user's families
-- SECURITY DEFINER runs as the database owner, bypassing RLS and preventing recursion
CREATE OR REPLACE FUNCTION public.get_user_families()
RETURNS SETOF uuid AS $$
BEGIN
  RETURN QUERY SELECT family_id FROM public.family_members WHERE user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Create a SECURITY DEFINER function to check if user is a family admin
CREATE OR REPLACE FUNCTION public.is_family_admin(check_family_id uuid)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.family_members 
    WHERE family_id = check_family_id 
    AND user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Recreate the SELECT policy using the safe function
CREATE POLICY "Users can read family members" ON public.family_members FOR SELECT
  USING (
    user_id = auth.uid() 
    OR 
    family_id IN (SELECT public.get_user_families())
  );

-- 4. Recreate the INSERT policy using the safe function
CREATE POLICY "Admins can insert new family_members" ON public.family_members 
  FOR INSERT 
  WITH CHECK (
    public.is_family_admin(family_id)
  );
