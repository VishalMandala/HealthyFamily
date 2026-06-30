-- ==========================================
-- 0065_dispute_refunds.sql
-- Add refund and appointment fields to platform_disputes
-- ==========================================

ALTER TABLE public.platform_disputes
ADD COLUMN IF NOT EXISTS appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS refund_status TEXT DEFAULT 'none' CHECK (refund_status IN ('none', 'pending', 'refunded', 'rejected')),
ADD COLUMN IF NOT EXISTS refund_amount NUMERIC(10, 2);
