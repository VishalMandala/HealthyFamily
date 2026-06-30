-- ==========================================
-- 0066_prescription_templates.sql
-- Prescription templates for rapid prescribing
-- ==========================================

CREATE TABLE IF NOT EXISTS public.prescription_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
    template_name TEXT NOT NULL,
    medications JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.prescription_templates ENABLE ROW LEVEL SECURITY;

-- Policy: Doctors can only see/modify their own templates
CREATE POLICY "Doctors can manage their own templates"
    ON public.prescription_templates FOR ALL
    USING (doctor_id IN (
        SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    ));
