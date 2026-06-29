-- ==========================================
-- 0059_hospital_institution_architecture.sql
-- Hospital Admins, Pharmacy Branching, and Care Episodes
-- ==========================================

-- 1. Pharmacy Branching (Parent-Child Hospitals)
ALTER TABLE public.hospitals 
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_hospitals_parent_id ON public.hospitals(parent_id);


-- 2. Hospital Admins
CREATE TABLE IF NOT EXISTS public.hospital_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE NOT NULL,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'admin' NOT NULL, -- 'admin', 'billing', 'scheduler'
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(hospital_id, auth_user_id)
);

ALTER TABLE public.hospital_admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hospital Admins can view their own assignments" ON public.hospital_admins
FOR SELECT USING (auth_user_id = auth.uid());

-- Allow admins to read the hospital they administer
CREATE POLICY "Hospital Admins can read their hospital" ON public.hospitals
FOR SELECT USING (
  id IN (
    SELECT hospital_id FROM public.hospital_admins WHERE auth_user_id = auth.uid()
  )
);

-- Allow admins to update their hospital
CREATE POLICY "Hospital Admins can update their hospital" ON public.hospitals
FOR UPDATE USING (
  id IN (
    SELECT hospital_id FROM public.hospital_admins WHERE auth_user_id = auth.uid() AND role = 'admin'
  )
);


-- 3. Care Episodes (Temporary Access for Doctors)
CREATE TABLE IF NOT EXISTS public.care_episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'active' NOT NULL, -- 'active', 'discharged'
  admitted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  discharged_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.care_episode_doctors (
  episode_id UUID REFERENCES public.care_episodes(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
  granted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(episode_id, doctor_id)
);

ALTER TABLE public.care_episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_episode_doctors ENABLE ROW LEVEL SECURITY;

-- Patients can see their own care episodes
CREATE POLICY "Patients can view their care episodes" ON public.care_episodes
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp
    JOIN public.family_members fm ON pp.family_id = fm.family_id
    WHERE pp.id = public.care_episodes.profile_id
      AND fm.user_id = auth.uid()
  )
);

-- Doctors can see episodes they are assigned to
CREATE POLICY "Doctors can view assigned care episodes" ON public.care_episodes
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.care_episode_doctors ced
    JOIN public.doctors d ON ced.doctor_id = d.id
    WHERE ced.episode_id = public.care_episodes.id
      AND d.auth_user_id = auth.uid()
  )
);

-- Doctors can see their assignment records
CREATE POLICY "Doctors can view their care episode assignments" ON public.care_episode_doctors
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.doctors d
    WHERE d.id = public.care_episode_doctors.doctor_id
      AND d.auth_user_id = auth.uid()
  )
);


-- 4. Update Vault Documents RLS for Episode of Care
DROP POLICY IF EXISTS "Doctors can access vault docs during active episodes" ON public.vault_documents;

CREATE POLICY "Doctors can access vault docs during active episodes" ON public.vault_documents
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.care_episodes ce
    JOIN public.care_episode_doctors ced ON ce.id = ced.episode_id
    JOIN public.doctors d ON ced.doctor_id = d.id
    WHERE ce.profile_id = public.vault_documents.profile_id
      AND ce.status = 'active'
      AND d.auth_user_id = auth.uid()
  )
);
