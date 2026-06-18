-- Migration: 0017_family_architecture.sql
-- Purpose: Implement Workspace Model, Role Delegation, Privacy Toggles, and Limits

-- 1. Add status and allow_caregiver_edits to family_members
ALTER TABLE public.family_members 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' CHECK (status IN ('pending', 'active', 'rejected'));

-- 2. Add cross-workspace sharing columns to patient_profiles
ALTER TABLE public.patient_profiles 
ADD COLUMN IF NOT EXISTS shared_family_id UUID REFERENCES public.families(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS allow_caregiver_edits BOOLEAN DEFAULT false;

-- 3. Profile Limits Trigger (max 6 per family)
CREATE OR REPLACE FUNCTION public.check_family_profile_limit()
RETURNS TRIGGER AS $$
DECLARE
  profile_count INT;
BEGIN
  SELECT COUNT(*) INTO profile_count
  FROM public.patient_profiles
  WHERE family_id = NEW.family_id;

  IF profile_count >= 6 THEN
    RAISE EXCEPTION 'A family cannot have more than 6 patient profiles.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_family_profile_limit ON public.patient_profiles;
CREATE TRIGGER trg_check_family_profile_limit
BEFORE INSERT ON public.patient_profiles
FOR EACH ROW
EXECUTE FUNCTION public.check_family_profile_limit();

-- 4. Cross-Workspace Read Access (RLS)
-- Allow members of the shared family to read profiles
CREATE POLICY "Shared Family members can read profiles" ON public.patient_profiles
FOR SELECT
USING (
  shared_family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active')
);

-- Allow Caregivers/Admins in the shared family to UPDATE profiles IF allow_caregiver_edits is true
CREATE POLICY "Shared Family caregivers can edit profiles" ON public.patient_profiles
FOR UPDATE
USING (
  allow_caregiver_edits = true 
  AND shared_family_id IN (
    SELECT family_id FROM public.family_members 
    WHERE user_id = auth.uid() AND status = 'active' AND role IN ('admin', 'owner', 'caregiver')
  )
);

-- Allow reading fitness data for shared profiles
CREATE POLICY "Shared Family members can read fitness data" ON public.fitness_daily
FOR SELECT
USING (
  profile_id IN (
    SELECT id FROM public.patient_profiles 
    WHERE shared_family_id IN (
      SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
    )
  )
);
