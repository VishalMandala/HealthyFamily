-- Drop existing to recreate with correct table names
DROP TABLE IF EXISTS public.screening_completions CASCADE;

-- Create screening_completions table
CREATE TABLE IF NOT EXISTS public.screening_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    guideline_id TEXT NOT NULL,
    completed_date DATE NOT NULL,
    result_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_screening_completions_profile_id ON public.screening_completions(profile_id);
CREATE INDEX IF NOT EXISTS idx_screening_completions_guideline_id ON public.screening_completions(guideline_id);

-- Enable RLS
ALTER TABLE public.screening_completions ENABLE ROW LEVEL SECURITY;

-- Policies

-- Users can read screening completions for profiles in their active families
CREATE POLICY "Users can view family screening completions" ON public.screening_completions
    FOR SELECT USING (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

-- Users can insert screening completions for profiles in their active families
CREATE POLICY "Users can insert family screening completions" ON public.screening_completions
    FOR INSERT WITH CHECK (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

-- Users can update their own family screening completions
CREATE POLICY "Users can update family screening completions" ON public.screening_completions
    FOR UPDATE USING (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    ) WITH CHECK (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

-- Users can delete their own family screening completions
CREATE POLICY "Users can delete family screening completions" ON public.screening_completions
    FOR DELETE USING (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to update updated_at timestamp
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.screening_completions
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();
