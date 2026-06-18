-- ==========================================
-- 0012_doctor_platform.sql
-- Module 1: Doctor Authentication & Multi-tenant Marketplace
-- ==========================================

-- ── 1. Modify Doctors Table ─────────────────────────────────

-- Allow doctors to exist globally (not tied to a specific family)
ALTER TABLE public.doctors ALTER COLUMN family_id DROP NOT NULL;

-- Link to Supabase Auth so doctors can log in
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- ── 2. Family ↔ Doctor Link (Junction Table) ───────────────

CREATE TABLE IF NOT EXISTS public.family_doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'active', -- active, inactive, pending
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(family_id, doctor_id)
);

-- Enable RLS
ALTER TABLE public.family_doctors ENABLE ROW LEVEL SECURITY;

-- Families can manage their own links
CREATE POLICY "Families can manage their doctor links" ON public.family_doctors
  FOR ALL USING (
    family_id IN (
      SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
  );

-- Doctors can see their own links
CREATE POLICY "Doctors can see their links" ON public.family_doctors
  FOR SELECT USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    )
  );

-- ── 3. Update Doctors RLS Policies ──────────────────────────

-- Doctors can manage their own profiles
CREATE POLICY "Doctors can manage own profile" ON public.doctors
  FOR ALL USING (auth_user_id = auth.uid());

-- Families can read doctors they are linked to (or created themselves)
CREATE POLICY "Families can read linked doctors" ON public.doctors
  FOR SELECT USING (
    family_id IN (
      SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
    OR
    id IN (
      SELECT doctor_id FROM public.family_doctors WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

-- Enable realtime for the new table
ALTER PUBLICATION supabase_realtime ADD TABLE public.family_doctors;
