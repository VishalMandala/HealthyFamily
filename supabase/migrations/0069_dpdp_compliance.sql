-- ==========================================
-- 0069_dpdp_compliance.sql
-- Tier 0: DPDP Consent Ledger, Audit Log, and Child Consent
-- ==========================================

-- 1. DPDP Consent Ledger
CREATE TABLE IF NOT EXISTS public.dpdp_consent_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
    granted_by_user_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT NOT NULL,
    purpose TEXT NOT NULL CHECK (purpose IN ('clinical_care', 'ai_processing', 'abdm_sync', 'research', 'telemedicine')),
    status TEXT NOT NULL CHECK (status IN ('active', 'withdrawn', 'deleted')),
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    withdrawn_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(profile_id, purpose, version)
);

ALTER TABLE public.dpdp_consent_ledger ENABLE ROW LEVEL SECURITY;

-- Consent Ledger RLS
CREATE POLICY "Users can view consent for their family profiles" ON public.dpdp_consent_ledger
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert consent for their family profiles" ON public.dpdp_consent_ledger
  FOR INSERT WITH CHECK (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update consent for their family profiles" ON public.dpdp_consent_ledger
  FOR UPDATE USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );


-- 2. DPDP Append-Only Audit Log
CREATE TABLE IF NOT EXISTS public.dpdp_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
    actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (action IN ('read', 'write', 'share', 'export', 'delete')),
    resource_type TEXT NOT NULL,
    resource_id UUID,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.dpdp_audit_log ENABLE ROW LEVEL SECURITY;

-- Prevent UPDATE or DELETE entirely for audit log via Triggers
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Updates and deletes are strictly prohibited on the DPDP audit log.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_audit_log_mutation
BEFORE UPDATE OR DELETE ON public.dpdp_audit_log
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- Audit Log RLS (Read-only for family members, Insert allowed)
CREATE POLICY "Users can view audit logs for their family profiles" ON public.dpdp_audit_log
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert audit logs for their family profiles" ON public.dpdp_audit_log
  FOR INSERT WITH CHECK (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );


-- 3. Parental Consent for Child Members
ALTER TABLE public.patient_profiles
ADD COLUMN IF NOT EXISTS parental_consent_verified_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS guardian_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
