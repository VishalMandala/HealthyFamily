-- ==========================================
-- 0034_abha_integration.sql
-- Add ABHA linkage flag to patient profiles
-- ==========================================

ALTER TABLE public.patient_profiles
ADD COLUMN IF NOT EXISTS is_abha_linked BOOLEAN DEFAULT false;
-- 0034_insurance_wallet.sql
-- Create Smart Insurance Wallet Tables

CREATE TABLE public.health_insurance_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  provider_name TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  policy_number TEXT NOT NULL,
  group_number TEXT,
  type TEXT NOT NULL CHECK (type IN ('individual', 'family_floater', 'corporate')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  coverage_amount NUMERIC(10, 2) NOT NULL,
  utilized_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  premium_amount NUMERIC(10, 2),
  issue_date DATE,
  renewal_date DATE NOT NULL,
  primary_member_id UUID REFERENCES public.patient_profiles(id) ON DELETE SET NULL,
  document_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE public.insurance_covered_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id UUID NOT NULL REFERENCES public.health_insurance_policies(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  member_id_str TEXT, -- Sometimes specific family members have suffix IDs on the main policy
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(policy_id, profile_id)
);

-- RLS Policies for health_insurance_policies
ALTER TABLE public.health_insurance_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view insurance policies for their family"
ON public.health_insurance_policies FOR SELECT
USING (family_id IN (
  SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
));

CREATE POLICY "Users can manage insurance policies for their family"
ON public.health_insurance_policies FOR ALL
USING (family_id IN (
  SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
));

-- RLS Policies for insurance_covered_members
ALTER TABLE public.insurance_covered_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view covered members for their family"
ON public.insurance_covered_members FOR SELECT
USING (policy_id IN (
  SELECT id FROM public.health_insurance_policies WHERE family_id IN (
    SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
  )
));

CREATE POLICY "Users can manage covered members for their family"
ON public.insurance_covered_members FOR ALL
USING (policy_id IN (
  SELECT id FROM public.health_insurance_policies WHERE family_id IN (
    SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND status = 'active'
  )
));


