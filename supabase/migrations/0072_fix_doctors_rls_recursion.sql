-- ==========================================
-- 0072_fix_doctors_rls_recursion.sql
-- Fix infinite RLS recursion: doctors <-> family_doctors circular dependency
-- 
-- Root cause: 
--   doctors."Families can read linked doctors" → queries family_doctors
--   family_doctors."Doctors can see their links" → queries doctors
--   → evaluates ALL doctors policies → queries family_doctors again → ∞
--
-- Also: patient_profiles."Doctors can read linked patient profiles" 
--   → queries family_doctors → doctors → ∞ (same loop)
--
-- Fix strategy:
-- 1. Replace the "Doctors can see their links" policy on family_doctors
--    to use auth.uid() directly instead of querying the doctors table.
--    This breaks the circular dependency.
-- 2. Replace the "Doctors can read linked patient profiles" policy on patient_profiles
--    to use auth.uid() directly instead of going through doctors → family_doctors.
-- 3. Clean up overlapping FOR ALL / FOR SELECT policies on doctors
--    that cause redundant evaluation.
-- ==========================================

-- ============================================
-- STEP 1: Fix family_doctors — break the cycle
-- ============================================

-- The problem policy: "Doctors can see their links" queries the doctors table
-- to find doctor_id WHERE doctors.auth_user_id = auth.uid().
-- Fix: Look up the doctor_id directly from auth_user_id without querying the doctors table
-- by using a SECURITY DEFINER helper function that bypasses RLS.

CREATE OR REPLACE FUNCTION public.get_doctor_id_for_user(p_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.doctors WHERE auth_user_id = p_user_id LIMIT 1;
$$;

-- Now replace the problematic policy
DROP POLICY IF EXISTS "Doctors can see their links" ON public.family_doctors;

CREATE POLICY "Doctors can see their links" ON public.family_doctors
  FOR SELECT USING (
    doctor_id = public.get_doctor_id_for_user(auth.uid())
  );


-- ============================================
-- STEP 2: Fix patient_profiles — break the other arm
-- ============================================

-- The problem policy: "Doctors can read linked patient profiles" 
-- queries family_doctors → doctors → recursion.
-- Fix: Use the same SECURITY DEFINER function to get doctor_id directly.

DROP POLICY IF EXISTS "Doctors can read linked patient profiles" ON public.patient_profiles;

CREATE POLICY "Doctors can read linked patient profiles" ON public.patient_profiles
  FOR SELECT USING (
    family_id IN (
      SELECT fd.family_id 
      FROM public.family_doctors fd
      WHERE fd.status = 'active' 
        AND fd.doctor_id = public.get_doctor_id_for_user(auth.uid())
    )
  );


-- ============================================
-- STEP 3: Clean up overlapping doctors policies
-- ============================================

-- Currently there are 4 policies on doctors, including overlapping FOR ALL and FOR SELECT:
--   1. "Doctors can manage own profile" (FOR ALL) - auth_user_id = auth.uid()
--   2. "Families can read linked doctors" (FOR SELECT) - queries family_doctors (RECURSIVE!)
--   3. "Users can manage family doctors" (FOR ALL) - family_members join
--   4. "Users can read global and family doctors" (FOR SELECT) - family_id IS NULL OR family_members
--
-- The FOR ALL policies already cover SELECT, making the FOR SELECT policies redundant
-- AND one of them ("Families can read linked doctors") is the recursive one.
--
-- Clean fix: Drop the recursive "Families can read linked doctors" policy entirely.
-- The "Users can read global and family doctors" already covers the family-scoped reads,
-- and "Doctors can manage own profile" covers the doctor's own access.

DROP POLICY IF EXISTS "Families can read linked doctors" ON public.doctors;

-- Also replace the "Families can read linked doctors" functionality with a non-recursive version
-- that uses our SECURITY DEFINER function. This covers the case where a family has linked
-- a doctor via family_doctors and that doctor needs to be visible.
CREATE POLICY "Families can read linked doctors via family_doctors" ON public.doctors
  FOR SELECT USING (
    id IN (
      SELECT fd.doctor_id 
      FROM public.family_doctors fd
      WHERE fd.family_id IN (
        SELECT get_user_families()
      )
    )
  );
