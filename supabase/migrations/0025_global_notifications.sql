-- ==========================================
-- 0025_global_notifications.sql
-- Allow platform-wide broadcasts (no family_id required)
-- ==========================================

-- Drop the NOT NULL constraint on family_id
ALTER TABLE public.notifications ALTER COLUMN family_id DROP NOT NULL;

-- Update RLS policies to allow reading global notifications
DROP POLICY IF EXISTS "Users can access family notifications" ON public.notifications;

CREATE POLICY "Users can access family or global notifications" ON public.notifications FOR SELECT USING (
  family_id IS NULL OR 
  EXISTS (SELECT 1 FROM public.family_members fm WHERE fm.family_id = public.notifications.family_id AND fm.user_id = auth.uid())
);
