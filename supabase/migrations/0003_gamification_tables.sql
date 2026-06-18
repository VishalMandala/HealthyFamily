-- ==========================================
-- 0003_gamification_tables.sql
-- Phase 3: Gamification (Medication Doses & Streaks)
-- ==========================================

DROP TABLE IF EXISTS public.medication_doses CASCADE;

-- 11. Medication Doses (Individual logs)
CREATE TABLE public.medication_doses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  medication_id UUID REFERENCES public.medications(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  time_of_day TEXT NOT NULL,
  status TEXT NOT NULL, -- 'taken', 'skipped', 'missed', 'pending'
  logged_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(medication_id, date, time_of_day)
);

-- Enable RLS
ALTER TABLE public.medication_doses ENABLE ROW LEVEL SECURITY;

-- Gamification RLS Policies
CREATE POLICY "Users can access family medication doses" ON public.medication_doses FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.medication_doses.profile_id AND fm.user_id = auth.uid())
);
