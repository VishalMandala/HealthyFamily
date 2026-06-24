-- ==========================================
-- 0036_profile_names_and_phone.sql
-- Refactor Profile Schema for Names and Phone
-- ==========================================

-- 1. Add new columns
ALTER TABLE public.patient_profiles 
ADD COLUMN first_name TEXT,
ADD COLUMN middle_name TEXT,
ADD COLUMN last_name TEXT,
ADD COLUMN phone TEXT;

-- 2. Backfill existing data
-- We will split the existing "name" column by the first space.
-- Everything after the first space goes to last_name. If no space, it all goes to first_name.
UPDATE public.patient_profiles
SET 
    first_name = CASE 
        WHEN position(' ' in name) > 0 THEN substring(name from 1 for position(' ' in name) - 1)
        ELSE name 
    END,
    last_name = CASE 
        WHEN position(' ' in name) > 0 THEN substring(name from position(' ' in name) + 1)
        ELSE '' 
    END;

-- 3. Make first_name and last_name required now that they are backfilled
ALTER TABLE public.patient_profiles 
ALTER COLUMN first_name SET NOT NULL,
ALTER COLUMN last_name SET NOT NULL;

-- 4. Drop the old name column
ALTER TABLE public.patient_profiles 
DROP COLUMN name;
