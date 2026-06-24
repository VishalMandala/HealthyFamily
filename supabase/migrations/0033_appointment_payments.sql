-- ==========================================
-- 0033_appointment_payments.sql
-- Add payment columns to appointments
-- ==========================================

ALTER TABLE public.appointments
ADD COLUMN IF NOT EXISTS payment_status VARCHAR DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS payment_method VARCHAR,
ADD COLUMN IF NOT EXISTS payment_id VARCHAR,
ADD COLUMN IF NOT EXISTS amount NUMERIC;
