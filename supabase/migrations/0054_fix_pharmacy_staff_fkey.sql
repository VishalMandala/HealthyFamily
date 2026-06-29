-- ==========================================
-- 0054_fix_pharmacy_staff_fkey.sql
-- Fix foreign key for pharmacy staff to point to public.users
-- ==========================================

-- Drop the old constraint
ALTER TABLE public.pharmacy_staff 
  DROP CONSTRAINT IF EXISTS pharmacy_staff_user_id_fkey;

-- Add the new constraint pointing to public.users
ALTER TABLE public.pharmacy_staff 
  ADD CONSTRAINT pharmacy_staff_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES public.users(id) 
  ON DELETE CASCADE;
