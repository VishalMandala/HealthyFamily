-- ==========================================
-- 0023_admin_role.sql
-- Admin Portal Security
-- ==========================================

-- 1. Add is_admin flag to users table
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Note: We intentionally DO NOT update the handle_new_user trigger to set is_admin.
-- Admins must be explicitly granted access via a direct database update by the DBA.
