-- ==========================================
-- 0022_doctor_patient_rls.sql
-- Doctor Platform Phase 2: Appointments & Patient Access
-- ==========================================

-- ── 1. Modify Appointments Table ────────────────────────────

-- Add platform_doctor_id to link appointments directly to a registered doctor
ALTER TABLE public.appointments 
ADD COLUMN IF NOT EXISTS platform_doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL;

-- ── 2. Doctor Access to Appointments ────────────────────────

-- Doctors can see their own appointments
CREATE POLICY "Doctors can read their appointments" ON public.appointments
  FOR SELECT USING (
    platform_doctor_id IN (
      SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    )
  );

-- Doctors can update their own appointments (e.g. change status, add notes)
CREATE POLICY "Doctors can update their appointments" ON public.appointments
  FOR UPDATE USING (
    platform_doctor_id IN (
      SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    )
  );

-- ── 3. Doctor Access to Patient Profiles ────────────────────

-- Doctors can read patient profiles if they are linked to the patient's family
CREATE POLICY "Doctors can read linked patient profiles" ON public.patient_profiles
  FOR SELECT USING (
    family_id IN (
      SELECT family_id FROM public.family_doctors 
      WHERE status = 'active' AND doctor_id IN (
        SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
      )
    )
  );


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
