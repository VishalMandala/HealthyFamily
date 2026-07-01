-- Radiology Reports Table

CREATE TABLE IF NOT EXISTS public.radiology_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  report_type TEXT NOT NULL,
  clinical_indication TEXT,
  findings TEXT NOT NULL,
  impression TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('normal', 'benign', 'attention_needed', 'urgent')),
  date DATE NOT NULL,
  source_document_id UUID REFERENCES public.vault_documents(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.radiology_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their family's radiology reports" ON public.radiology_reports
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert radiology reports for their family" ON public.radiology_reports
  FOR INSERT WITH CHECK (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update their family's radiology reports" ON public.radiology_reports
  FOR UPDATE USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete their family's radiology reports" ON public.radiology_reports
  FOR DELETE USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );
