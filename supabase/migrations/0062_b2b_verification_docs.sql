-- ==========================================
-- 0062_b2b_verification_docs.sql
-- Add verification_documents to Hospitals and Diagnostic Centers
-- ==========================================

-- 1. Add verification_documents to Hospitals
ALTER TABLE public.hospitals 
ADD COLUMN IF NOT EXISTS verification_documents JSONB DEFAULT '[]'::jsonb;

-- 2. Add verification_documents to Diagnostic Centers
ALTER TABLE public.diagnostic_centers 
ADD COLUMN IF NOT EXISTS verification_documents JSONB DEFAULT '[]'::jsonb;

-- 3. Create Storage Buckets
INSERT INTO storage.buckets (id, name, public)
VALUES ('hospital-documents', 'hospital-documents', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('diagnostic-documents', 'diagnostic-documents', false)
ON CONFLICT (id) DO NOTHING;

-- 4. Storage Policies for hospital-documents
CREATE POLICY "Authenticated users can upload hospital documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hospital-documents');

CREATE POLICY "Users can read their own hospital documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'hospital-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 5. Storage Policies for diagnostic-documents
CREATE POLICY "Authenticated users can upload diagnostic documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'diagnostic-documents');

CREATE POLICY "Users can read their own diagnostic documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'diagnostic-documents' AND auth.uid()::text = (storage.foldername(name))[1]);
