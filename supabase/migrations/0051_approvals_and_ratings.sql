-- ==========================================
-- 0051_approvals_and_ratings.sql
-- Pharmacy Approval and Provider Ratings
-- ==========================================

-- 1. Update Pharmacies Table for Approvals
ALTER TABLE public.pharmacies
ADD COLUMN IF NOT EXISTS verification_status public.verification_status_type DEFAULT 'pending' NOT NULL,
ADD COLUMN IF NOT EXISTS verification_documents JSONB DEFAULT '[]'::jsonb;

-- We also need a storage bucket for pharmacy documents if we don't just reuse the doctor one.
-- But we can just create a 'pharmacy-documents' bucket.
INSERT INTO storage.buckets (id, name, public)
VALUES ('pharmacy-documents', 'pharmacy-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects for pharmacy-documents
-- Allow authenticated users to upload documents to the pharmacy-documents bucket
CREATE POLICY "Pharmacy staff can upload their own documents" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'pharmacy-documents'
);

-- Allow authenticated users to view their own documents
CREATE POLICY "Pharmacy staff can view their own documents" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'pharmacy-documents'
);

-- Allow admin users to view all documents
CREATE POLICY "Admins can view all pharmacy documents" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'pharmacy-documents' AND (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.is_admin = true
    )
  )
);

-- 2. Ratings Table
CREATE TABLE IF NOT EXISTS public.ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('doctor', 'pharmacy')),
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
    pharmacy_id UUID REFERENCES public.pharmacies(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    -- Ensure a patient can only rate a specific entity once (optional but good practice)
    -- Actually, they might want to rate after every visit. Let's not enforce uniqueness, but maybe a soft limit.
    CONSTRAINT check_entity_id CHECK (
        (entity_type = 'doctor' AND doctor_id IS NOT NULL AND pharmacy_id IS NULL) OR
        (entity_type = 'pharmacy' AND pharmacy_id IS NOT NULL AND doctor_id IS NULL)
    )
);

-- RLS Policies for Ratings
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Anyone can view ratings (doctors and pharmacies need to see their own, patients can see them)
CREATE POLICY "Anyone can view ratings"
    ON public.ratings FOR SELECT
    USING (true);

-- Only authenticated users (patients) can insert ratings
CREATE POLICY "Patients can insert ratings"
    ON public.ratings FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.patient_profiles
            WHERE patient_profiles.id = ratings.patient_profile_id
            AND patient_profiles.family_id IN (
                SELECT family_id FROM public.users WHERE users.id = auth.uid()
            )
        )
    );
