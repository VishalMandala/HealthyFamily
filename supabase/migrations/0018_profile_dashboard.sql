-- ==========================================
-- 0018_profile_dashboard.sql
-- Upgrades for Unified Profile Dashboard
-- ==========================================

-- 1. Modify patient_profiles
ALTER TABLE public.patient_profiles
ADD COLUMN IF NOT EXISTS allergies JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS chronic_conditions TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS abha_number TEXT,
ADD COLUMN IF NOT EXISTS abha_linked_at TIMESTAMPTZ;

-- 2. Modify medications
ALTER TABLE public.medications
ADD COLUMN IF NOT EXISTS is_critical BOOLEAN DEFAULT false;

-- 3. Modify vault_documents
ALTER TABLE public.vault_documents
ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'upload';

-- 4. Create medication_logs for Today's Medicines widget
CREATE TABLE IF NOT EXISTS public.medication_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  medication_id UUID REFERENCES public.medications(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('taken', 'skipped', 'pending')),
  notes TEXT,
  logged_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(medication_id, date) -- A specific medication can only have one log entry per day
);

-- Enable RLS
ALTER TABLE public.medication_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for medication_logs
CREATE POLICY "Users can access family medication logs" ON public.medication_logs FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp 
    JOIN public.family_members fm ON pp.family_id = fm.family_id 
    WHERE pp.id = public.medication_logs.profile_id AND fm.user_id = auth.uid()
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp 
    JOIN public.family_members fm ON pp.family_id = fm.family_id 
    WHERE pp.id = public.medication_logs.profile_id AND fm.user_id = auth.uid()
  )
);
