-- ==========================================
-- 0064_emergency_profile_link.sql
-- Link emergency access tokens directly to patient profiles
-- ==========================================

ALTER TABLE public.emergency_access_tokens 
ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE;
