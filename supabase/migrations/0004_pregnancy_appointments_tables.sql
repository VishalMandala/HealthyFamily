-- ==========================================
-- 0004_pregnancy_appointments_tables.sql
-- Phase 4: Appointments and Pregnancy Sync
-- ==========================================

DROP TABLE IF EXISTS public.pregnancy_kick_counts CASCADE;
DROP TABLE IF EXISTS public.pregnancy_weight_logs CASCADE;
DROP TABLE IF EXISTS public.pregnancy_profiles CASCADE;
DROP TABLE IF EXISTS public.appointments CASCADE;

-- 12. Appointments
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  doctor_name TEXT,
  hospital TEXT,
  location TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  date_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  notes TEXT,
  reminders JSONB DEFAULT '[]'::jsonb,
  google_calendar_event_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Pregnancy Profiles
CREATE TABLE public.pregnancy_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  due_date DATE NOT NULL,
  last_period_date DATE NOT NULL,
  current_week INTEGER NOT NULL,
  trimester INTEGER NOT NULL,
  supplements JSONB DEFAULT '[]'::jsonb,
  milestones JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Pregnancy Weight Logs
CREATE TABLE public.pregnancy_weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pregnancy_id UUID REFERENCES public.pregnancy_profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  weight NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Pregnancy Kick Counts
CREATE TABLE public.pregnancy_kick_counts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pregnancy_id UUID REFERENCES public.pregnancy_profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  count INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pregnancy_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pregnancy_weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pregnancy_kick_counts ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Appointments
CREATE POLICY "Users can access family appointments" ON public.appointments FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.appointments.profile_id AND fm.user_id = auth.uid())
);

-- Pregnancy Profiles
CREATE POLICY "Users can access family pregnancy profiles" ON public.pregnancy_profiles FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.pregnancy_profiles.profile_id AND fm.user_id = auth.uid())
);

-- Pregnancy Weight Logs
CREATE POLICY "Users can access family weight logs" ON public.pregnancy_weight_logs FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pregnancy_profiles preg JOIN public.patient_profiles pp ON preg.profile_id = pp.id JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE preg.id = public.pregnancy_weight_logs.pregnancy_id AND fm.user_id = auth.uid())
);

-- Pregnancy Kick Counts
CREATE POLICY "Users can access family kick counts" ON public.pregnancy_kick_counts FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pregnancy_profiles preg JOIN public.patient_profiles pp ON preg.profile_id = pp.id JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE preg.id = public.pregnancy_kick_counts.pregnancy_id AND fm.user_id = auth.uid())
);
