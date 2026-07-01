-- ==========================================
-- 0011_doctors_hospitals.sql
-- Module 1: Doctors, Hospitals & Patient-Visit System
-- ==========================================

-- Clean up to prevent "already exists" errors
DROP TABLE IF EXISTS public.visits CASCADE;
DROP TABLE IF EXISTS public.doctor_hospitals CASCADE;
DROP TABLE IF EXISTS public.hospitals CASCADE;
DROP TABLE IF EXISTS public.doctors CASCADE;
DROP TABLE IF EXISTS public.family_doctors CASCADE;

DROP TYPE IF EXISTS public.visit_status CASCADE;

-- ── Enums ───────────────────────────────────────────────────

CREATE TYPE public.visit_status AS ENUM (
  'scheduled',
  'in-progress',
  'completed',
  'cancelled',
  'no-show'
);

-- ── 1. Doctors ──────────────────────────────────────────────

CREATE TABLE public.doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,

  -- Identity
  name TEXT NOT NULL,
  specialization TEXT NOT NULL DEFAULT 'general',
  qualification TEXT,
  phone TEXT,
  email TEXT,
  bio TEXT,
  avatar_url TEXT,

  -- Structured Address
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'India',

  -- Geo-coordinates (for Google Maps)
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,

  -- Operational
  working_hours JSONB DEFAULT '{}'::jsonb,
  consultation_fees JSONB DEFAULT '{}'::jsonb,
  rating NUMERIC(2,1) DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ── 2. Hospitals / Clinics ──────────────────────────────────

CREATE TABLE public.hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,

  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'hospital',  -- hospital | clinic | diagnostic-center | pharmacy

  phone TEXT,
  email TEXT,
  website TEXT,

  -- Structured Address
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'India',

  -- Geo-coordinates
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,

  -- Facilities (e.g., ["ICU", "Pharmacy", "Lab", "X-Ray"])
  facilities TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ── 3. Doctor ↔ Hospital Junction (Many-to-Many) ───────────

CREATE TABLE public.doctor_hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE NOT NULL,
  department TEXT,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(doctor_id, hospital_id)
);

-- ── 4. Patient Visits ───────────────────────────────────────

CREATE TABLE public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,

  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT,
  diagnosis TEXT,
  notes TEXT,
  ai_summary TEXT,

  prescriptions_given JSONB DEFAULT '[]'::jsonb,
  tests_ordered JSONB DEFAULT '[]'::jsonb,

  follow_up_date DATE,
  status public.visit_status DEFAULT 'completed' NOT NULL,

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ── 5. ALTER Appointments — Add doctor_id FK ────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'appointments'
      AND column_name = 'doctor_id'
  ) THEN
    ALTER TABLE public.appointments
      ADD COLUMN doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL;
  END IF;
END
$$;

-- ── Indexes ─────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_doctors_family_id ON public.doctors(family_id);
CREATE INDEX IF NOT EXISTS idx_doctors_specialization ON public.doctors(specialization);
CREATE INDEX IF NOT EXISTS idx_doctors_city ON public.doctors(city);
CREATE INDEX IF NOT EXISTS idx_hospitals_family_id ON public.hospitals(family_id);
CREATE INDEX IF NOT EXISTS idx_visits_profile_id ON public.visits(profile_id);
CREATE INDEX IF NOT EXISTS idx_visits_doctor_id ON public.visits(doctor_id);
CREATE INDEX IF NOT EXISTS idx_visits_visit_date ON public.visits(visit_date);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON public.appointments(doctor_id);

-- ==========================================
-- Row Level Security (RLS)
-- ==========================================

ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;

-- Doctors — family-scoped
CREATE POLICY "Users can access family doctors" ON public.doctors FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.doctors.family_id
      AND fm.user_id = auth.uid()
  )
);

-- Hospitals — family-scoped
CREATE POLICY "Users can access family hospitals" ON public.hospitals FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.family_id = public.hospitals.family_id
      AND fm.user_id = auth.uid()
  )
);

-- Doctor Hospitals — accessible if user can access the doctor
CREATE POLICY "Users can access doctor hospitals" ON public.doctor_hospitals FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.doctors d
    JOIN public.family_members fm ON fm.family_id = d.family_id
    WHERE d.id = public.doctor_hospitals.doctor_id
      AND fm.user_id = auth.uid()
  )
);

-- Visits — family-scoped via patient profile
CREATE POLICY "Users can access family visits" ON public.visits FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp
    JOIN public.family_members fm ON pp.family_id = fm.family_id
    WHERE pp.id = public.visits.profile_id
      AND fm.user_id = auth.uid()
  )
);

-- ==========================================
-- Supabase Realtime
-- ==========================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'doctors') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.doctors;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'visits') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.visits;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'appointments') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;
END $$;
-- ==========================================
-- 0012_doctor_platform.sql
-- Module 1: Doctor Authentication & Multi-tenant Marketplace
-- ==========================================

-- ── 1. Modify Doctors Table ─────────────────────────────────

-- Allow doctors to exist globally (not tied to a specific family)
ALTER TABLE public.doctors ALTER COLUMN family_id DROP NOT NULL;

-- Link to Supabase Auth so doctors can log in
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- ── 2. Family ↔ Doctor Link (Junction Table) ───────────────

CREATE TABLE IF NOT EXISTS public.family_doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'active', -- active, inactive, pending
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(family_id, doctor_id)
);

-- Enable RLS
ALTER TABLE public.family_doctors ENABLE ROW LEVEL SECURITY;

-- Families can manage their own links
CREATE POLICY "Families can manage their doctor links" ON public.family_doctors
  FOR ALL USING (
    family_id IN (
      SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
  );

-- Doctors can see their own links
CREATE POLICY "Doctors can see their links" ON public.family_doctors
  FOR SELECT USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    )
  );

-- ── 3. Update Doctors RLS Policies ──────────────────────────

-- Doctors can manage their own profiles
CREATE POLICY "Doctors can manage own profile" ON public.doctors
  FOR ALL USING (auth_user_id = auth.uid());

-- Families can read doctors they are linked to (or created themselves)
CREATE POLICY "Families can read linked doctors" ON public.doctors
  FOR SELECT USING (
    family_id IN (
      SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
    OR
    id IN (
      SELECT doctor_id FROM public.family_doctors WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

-- Enable realtime for the new table
ALTER PUBLICATION supabase_realtime ADD TABLE public.family_doctors;
