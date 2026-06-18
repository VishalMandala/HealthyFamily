-- ==========================================
-- 0002_expansion_tables.sql
-- Phase 3 & 4: Expansion Tables (Medications, Vaccinations, Vault, Metrics)
-- ==========================================

-- Clean up existing tables to prevent "already exists" errors
DROP TABLE IF EXISTS public.medications CASCADE;
DROP TABLE IF EXISTS public.vaccinations CASCADE;
DROP TABLE IF EXISTS public.health_metrics CASCADE;
DROP TABLE IF EXISTS public.vault_documents CASCADE;

-- 7. Medications
CREATE TABLE public.medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  purpose TEXT,
  prescribed_by TEXT,
  start_date DATE NOT NULL,
  end_date DATE,
  instructions TEXT,
  time_of_day TEXT[],
  status TEXT DEFAULT 'active' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 8. Vaccinations
CREATE TABLE public.vaccinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  target_age TEXT NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'upcoming' NOT NULL,
  completed_date DATE,
  hospital TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9. Vault Documents
CREATE TABLE public.vault_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  uploaded_by UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  date DATE NOT NULL,
  tags TEXT[],
  file_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 10. Health Metrics (Intelligence Timeline)
CREATE TABLE public.health_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  value NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  date DATE NOT NULL,
  trend TEXT NOT NULL,
  interpretation TEXT,
  source_document_id UUID REFERENCES public.vault_documents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS for expansion tables
ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_metrics ENABLE ROW LEVEL SECURITY;

-- Expansion RLS Policies
CREATE POLICY "Users can access family medications" ON public.medications FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.medications.profile_id AND fm.user_id = auth.uid())
);

CREATE POLICY "Users can access family vaccinations" ON public.vaccinations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.vaccinations.profile_id AND fm.user_id = auth.uid())
);

CREATE POLICY "Users can access family vault docs" ON public.vault_documents FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.vault_documents.profile_id AND fm.user_id = auth.uid())
);

CREATE POLICY "Users can access family health metrics" ON public.health_metrics FOR ALL USING (
  EXISTS (SELECT 1 FROM public.patient_profiles pp JOIN public.family_members fm ON pp.family_id = fm.family_id WHERE pp.id = public.health_metrics.profile_id AND fm.user_id = auth.uid())
);
