-- ==========================================
-- 0067_pharmacy_click_and_collect.sql
-- Add Click & Collect Payment and PIN fields
-- ==========================================

ALTER TABLE public.pharmacy_orders
ADD COLUMN IF NOT EXISTS is_paid BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS payment_method TEXT,
ADD COLUMN IF NOT EXISTS payment_id TEXT,
ADD COLUMN IF NOT EXISTS pickup_pin VARCHAR(4);
