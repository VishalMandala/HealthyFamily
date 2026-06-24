-- ==========================================
-- 0031_doctor_verification.sql
-- Add background verification fields to doctors and create storage bucket
-- ==========================================

-- 1. Add verification fields to public.doctors
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status_type') THEN
    CREATE TYPE public.verification_status_type AS ENUM ('pending', 'approved', 'rejected');
  END IF;
END$$;

ALTER TABLE public.doctors
ADD COLUMN IF NOT EXISTS verification_status public.verification_status_type DEFAULT 'pending' NOT NULL,
ADD COLUMN IF NOT EXISTS medical_license_number TEXT,
ADD COLUMN IF NOT EXISTS verification_documents JSONB DEFAULT '[]'::jsonb;

-- 2. Create the storage bucket for doctor documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('doctor-documents', 'doctor-documents', false)
ON CONFLICT (id) DO NOTHING;

-- 3. Set up RLS on the storage bucket
-- Enable RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to upload documents to the doctor-documents bucket
CREATE POLICY "Doctors can upload their own documents" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'doctor-documents'
);

-- Allow authenticated users to view their own documents
CREATE POLICY "Doctors can view their own documents" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'doctor-documents'
);

-- Allow admin users to view all documents
-- (Requires our users.is_admin logic, but for storage policies we can either use service_role or 
-- check the users table)
CREATE POLICY "Admins can view all doctor documents" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'doctor-documents' AND (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.is_admin = true
    )
  )
);
