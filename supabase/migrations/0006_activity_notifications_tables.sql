-- ==========================================
-- 0006_activity_notifications_tables.sql
-- Phase 6: Activity Feed & Notifications
-- ==========================================

DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.activities CASCADE;

-- 17. Activities (Global Family Feed)
CREATE TABLE public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- 18. Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  action_url TEXT
);

-- Enable RLS
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Activities RLS
CREATE POLICY "Users can access family activities" ON public.activities FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.activities.profile_id AND fm.user_id = auth.uid())
);

-- Notifications RLS
CREATE POLICY "Users can access family notifications" ON public.notifications FOR ALL USING (
  EXISTS (SELECT 1 FROM public.family_members fm WHERE fm.family_id = public.notifications.family_id AND fm.user_id = auth.uid())
);
