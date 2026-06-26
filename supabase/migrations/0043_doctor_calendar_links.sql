-- ==========================================
-- 0043_doctor_calendar_links.sql
-- Add booking_links to doctors table for Calendar Integrations
-- ==========================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'doctors'
      AND column_name = 'booking_links'
  ) THEN
    ALTER TABLE public.doctors
      ADD COLUMN booking_links JSONB DEFAULT '{}'::jsonb;
  END IF;
END
$$;
