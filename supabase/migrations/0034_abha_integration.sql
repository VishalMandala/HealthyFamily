-- ==========================================
-- 0034_abha_integration.sql
-- Add ABHA linkage flag to patient profiles
-- ==========================================

ALTER TABLE public.patient_profiles
ADD COLUMN IF NOT EXISTS is_abha_linked BOOLEAN DEFAULT false;
