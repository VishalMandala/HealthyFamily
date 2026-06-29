-- ============================================================
-- 0058_health_briefings.sql
-- AI-Powered Monthly Health Briefings
-- ============================================================

CREATE TABLE IF NOT EXISTS public.health_briefings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INTEGER NOT NULL,
    report_markdown TEXT NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(family_id, month, year)
);

-- Enable RLS
ALTER TABLE public.health_briefings ENABLE ROW LEVEL SECURITY;

-- Policy: Only family members can view their own briefings
CREATE POLICY "Family members can view their health briefings"
    ON public.health_briefings FOR SELECT
    USING (
        family_id IN (
            SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
        )
    );

-- Policy: Only Admins/Service Roles can insert (since it's generated via server action)
CREATE POLICY "Service roles can manage health briefings"
    ON public.health_briefings FOR ALL
    USING (
        (auth.jwt() ->> 'role') = 'service_role' OR 
        (auth.jwt() ->> 'role') = 'supabase_admin' OR
        (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    );
