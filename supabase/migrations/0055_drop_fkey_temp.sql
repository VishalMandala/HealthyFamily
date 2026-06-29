-- ==========================================
-- 0055_drop_fkey_temp.sql
-- Temporarily drop the constraint to debug the ID mismatch
-- ==========================================

ALTER TABLE public.pharmacy_staff 
  DROP CONSTRAINT IF EXISTS pharmacy_staff_user_id_fkey;
