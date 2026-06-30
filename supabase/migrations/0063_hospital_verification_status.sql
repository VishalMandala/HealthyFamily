-- ==========================================
-- 0063_hospital_verification_status.sql
-- Add verification_status to Hospitals
-- ==========================================

-- Add verification_status column to hospitals if it does not exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'hospitals' AND column_name = 'verification_status'
    ) THEN
        ALTER TABLE public.hospitals 
        ADD COLUMN verification_status public.verification_status_type DEFAULT 'pending' NOT NULL;
    END IF;
END $$;
