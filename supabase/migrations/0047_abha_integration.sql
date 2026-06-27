-- Add abha_connections table
CREATE TABLE IF NOT EXISTS public.abha_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    abha_address TEXT NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    last_synced_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(profile_id, abha_address)
);

-- Add abha_reference_id to vault_documents
ALTER TABLE public.vault_documents 
ADD COLUMN IF NOT EXISTS abha_reference_id TEXT UNIQUE;

-- Add abha_reference_id to medications (if we sync FHIR prescriptions)
ALTER TABLE public.medications 
ADD COLUMN IF NOT EXISTS abha_reference_id TEXT UNIQUE;

-- RLS Policies
ALTER TABLE public.abha_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their family's ABHA connections"
    ON public.abha_connections FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.patient_profiles
            WHERE patient_profiles.id = abha_connections.profile_id
            AND patient_profiles.family_id IN (
                SELECT family_id FROM public.users WHERE users.id = auth.uid()
            )
        )
    );
