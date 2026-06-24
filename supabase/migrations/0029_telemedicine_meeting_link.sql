-- ==========================================
-- 0029_telemedicine_meeting_link.sql
-- Add meeting_link to appointments for virtual consultations
-- ==========================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'appointments'
      AND column_name = 'meeting_link'
  ) THEN
    ALTER TABLE public.appointments
      ADD COLUMN meeting_link TEXT;
  END IF;
END
$$;
