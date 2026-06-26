-- Pediatric Growth Logs Table

CREATE TABLE IF NOT EXISTS public.pediatric_growth_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    weight_kg NUMERIC(5,2),
    height_cm NUMERIC(5,2),
    head_circ_cm NUMERIC(5,2),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_pediatric_growth_profile_id ON public.pediatric_growth_logs(profile_id);
CREATE INDEX IF NOT EXISTS idx_pediatric_growth_date ON public.pediatric_growth_logs(log_date);

-- Enable RLS
ALTER TABLE public.pediatric_growth_logs ENABLE ROW LEVEL SECURITY;

-- Policies

CREATE POLICY "Users can view family growth logs" ON public.pediatric_growth_logs
    FOR SELECT USING (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

CREATE POLICY "Users can insert family growth logs" ON public.pediatric_growth_logs
    FOR INSERT WITH CHECK (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

CREATE POLICY "Users can update family growth logs" ON public.pediatric_growth_logs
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

CREATE POLICY "Users can delete family growth logs" ON public.pediatric_growth_logs
    FOR DELETE USING (
        profile_id IN (
            SELECT p.id FROM public.patient_profiles p
            JOIN public.family_members fm ON p.family_id = fm.family_id
            WHERE fm.user_id = auth.uid() AND fm.status = 'active'
        )
    );

-- Trigger for updated_at
CREATE TRIGGER handle_pediatric_growth_updated_at BEFORE UPDATE ON public.pediatric_growth_logs
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

