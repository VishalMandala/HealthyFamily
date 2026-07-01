-- ==========================================
-- 0070_fhir_vault_unification.sql
-- Tier 0: Unify Legacy Tables into FHIR Model
-- ==========================================

-- 1. Create FHIR Document Reference (for Vault Docs, Discharge Summaries, etc.)
CREATE TABLE IF NOT EXISTS public.fhir_document_reference (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('current', 'superseded', 'entered-in-error')) DEFAULT 'current',
    type_code TEXT NOT NULL,
    type_display TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('clinical', 'diagnostic', 'administrative')),
    date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    content_url TEXT NOT NULL,
    content_type TEXT NOT NULL,
    title TEXT,
    is_parsed BOOLEAN DEFAULT false,
    is_indexed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.fhir_document_reference ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view fhir documents for their family profiles" ON public.fhir_document_reference
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert fhir documents for their family profiles" ON public.fhir_document_reference
  FOR INSERT WITH CHECK (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete their fhir documents" ON public.fhir_document_reference
  FOR DELETE USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );


-- 2. Retrofit FHIR Diagnostics to use Profile ID for Family Architecture compatibility
-- We add profile_id to the tables so it works with Family Vault, without breaking existing patient_id

ALTER TABLE public.fhir_diagnostic_report
ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE;

ALTER TABLE public.fhir_observation
ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE;

-- Update RLS for FHIR Diagnostics to allow family access via profile_id
DROP POLICY IF EXISTS "Patients can read own diagnostic reports" ON public.fhir_diagnostic_report;
CREATE POLICY "Patients can read own diagnostic reports" ON public.fhir_diagnostic_report
  FOR SELECT USING (
    patient_id = auth.uid() OR
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Patients can read own observations" ON public.fhir_observation;
CREATE POLICY "Patients can read own observations" ON public.fhir_observation
  FOR SELECT USING (
    patient_id = auth.uid() OR
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );


-- 3. Data Migration: Vault Documents -> FHIR Document Reference
-- Assuming vault_documents table exists (from 0002_expansion_tables.sql)
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vault_documents') THEN
    INSERT INTO public.fhir_document_reference (
      id, profile_id, status, type_code, type_display, category, date, content_url, content_type, title, is_parsed, is_indexed, created_at, updated_at
    )
    SELECT 
      id, profile_id, 'current', 'unspecified', category, 'clinical', date::timestamptz, file_url, file_type, title, is_parsed, false, created_at, updated_at
    FROM public.vault_documents
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;


-- 4. Data Migration: Radiology Reports -> FHIR Diagnostic Report
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'radiology_reports') THEN
    INSERT INTO public.fhir_diagnostic_report (
      id, profile_id, status, category, issued, source_pdf_url, created_at, updated_at
    )
    SELECT 
      id, profile_id, 'final', 'RAD', date::timestamptz, NULL, created_at, updated_at
    FROM public.radiology_reports
    ON CONFLICT (id) DO NOTHING;

    -- Note: Findings and Impressions should ideally be mapped to fhir_observation, but we'll map them later if needed.
  END IF;
END $$;


-- 5. Data Migration: Discharge Care Plans -> FHIR Document Reference
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'discharge_care_plans') THEN
    INSERT INTO public.fhir_document_reference (
      id, profile_id, status, type_code, type_display, category, date, content_url, content_type, title, is_parsed, is_indexed, created_at, updated_at
    )
    SELECT 
      id, profile_id, 'current', 'discharge-summary', 'Discharge Summary', 'clinical', discharge_date::timestamptz, '', 'application/json', 'Discharge Care Plan - ' || diagnosis, true, false, created_at, updated_at
    FROM public.discharge_care_plans
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
