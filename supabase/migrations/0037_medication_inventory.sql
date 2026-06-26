ALTER TABLE public.medications
ADD COLUMN reminders_enabled BOOLEAN DEFAULT false,
ADD COLUMN inventory JSONB;
