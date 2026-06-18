-- Discharge Care Plans Table

CREATE TABLE IF NOT EXISTS public.discharge_care_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  diagnosis TEXT NOT NULL,
  procedure_done TEXT,
  discharge_date DATE,
  care_plan JSONB NOT NULL DEFAULT '[]',
  medications JSONB NOT NULL DEFAULT '[]',
  emergency_signs JSONB NOT NULL DEFAULT '[]',
  follow_up_date DATE,
  follow_up_doctor TEXT,
  dietary_advice TEXT,
  activity_restrictions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.discharge_care_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their family's discharge care plans" ON public.discharge_care_plans
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert discharge care plans for their family" ON public.discharge_care_plans
  FOR INSERT WITH CHECK (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete their family's discharge care plans" ON public.discharge_care_plans
  FOR DELETE USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );
