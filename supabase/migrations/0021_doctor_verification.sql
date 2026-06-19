-- ==========================================
-- 0021_doctor_verification.sql
-- Adds background verification to the doctor platform
-- ==========================================

-- Add verification columns
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected'));
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS medical_license_number TEXT;

-- For existing mock doctors, we can auto-verify them so the app doesn't break
UPDATE public.doctors SET verification_status = 'verified' WHERE verification_status = 'pending';
