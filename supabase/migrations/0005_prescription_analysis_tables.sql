-- ==========================================
-- 0005_prescription_analysis_tables.sql
-- Phase 5: AI Document & Prescription Analysis
-- ==========================================

DROP TABLE IF EXISTS public.prescription_analyses CASCADE;

-- 16. Prescription Analyses
CREATE TABLE public.prescription_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  document_id UUID REFERENCES public.vault_documents(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  doctor_name TEXT,
  date DATE,
  medicines JSONB DEFAULT '[]'::jsonb NOT NULL,
  ai_notes TEXT,
  disclaimer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.prescription_analyses ENABLE ROW LEVEL SECURITY;

-- Prescription Analyses RLS
CREATE POLICY "Users can access family prescription analyses" ON public.prescription_analyses FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.prescription_analyses.profile_id AND fm.user_id = auth.uid())
);
