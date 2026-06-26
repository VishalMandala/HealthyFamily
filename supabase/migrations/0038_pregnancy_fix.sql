-- Fix pregnancy profile insert issues
ALTER TABLE public.pregnancy_profiles ALTER COLUMN last_period_date DROP NOT NULL;
