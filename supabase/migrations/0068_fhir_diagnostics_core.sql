-- ==========================================
-- 0068_fhir_diagnostics_core.sql
-- Phase 1: Data Model & Roles (FHIR Native)
-- ==========================================

-- 1. Reference Data Tables (LOINC, UCUM, Critical Values)
CREATE TABLE IF NOT EXISTS public.loinc_codes (
    code TEXT PRIMARY KEY,
    display TEXT NOT NULL,
    system TEXT DEFAULT 'http://loinc.org'
);

CREATE TABLE IF NOT EXISTS public.ucum_units (
    code TEXT PRIMARY KEY,
    display TEXT NOT NULL,
    system TEXT DEFAULT 'http://unitsofmeasure.org'
);

CREATE TABLE IF NOT EXISTS public.critical_values_table (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loinc_code TEXT REFERENCES public.loinc_codes(code) ON DELETE CASCADE,
    gender_applies TEXT CHECK (gender_applies IN ('male', 'female', 'all')) DEFAULT 'all',
    min_age_years INTEGER DEFAULT 0,
    max_age_years INTEGER DEFAULT 150,
    panic_low_value NUMERIC,
    panic_high_value NUMERIC,
    ucum_code TEXT REFERENCES public.ucum_units(code) ON DELETE RESTRICT
);

-- 2. New Diagnostic Roles (Phlebotomist, Lab Admin)
CREATE TABLE IF NOT EXISTS public.lab_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    center_id UUID REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
    role_type TEXT NOT NULL CHECK (role_type IN ('phlebotomist', 'lab_admin')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. FHIR Native Store Tables

-- ServiceRequest (Test Order)
CREATE TABLE IF NOT EXISTS public.fhir_service_request (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    requester_doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    performer_center_id UUID REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown')),
    intent TEXT DEFAULT 'order',
    code_loinc TEXT REFERENCES public.loinc_codes(code) ON DELETE SET NULL,
    code_text TEXT NOT NULL, 
    authored_on TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Task (Home Collection Job)
CREATE TABLE IF NOT EXISTS public.fhir_task (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    based_on_request_id UUID REFERENCES public.fhir_service_request(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('draft', 'requested', 'received', 'accepted', 'rejected', 'ready', 'cancelled', 'in-progress', 'on-hold', 'failed', 'completed', 'entered-in-error')),
    intent TEXT DEFAULT 'order',
    priority TEXT DEFAULT 'routine',
    description TEXT,
    for_patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    owner_phlebotomist_id UUID REFERENCES public.lab_roles(id) ON DELETE SET NULL,
    location_address TEXT NOT NULL,
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    doorstep_patient_pin VARCHAR(6),
    doorstep_phlebotomist_pin VARCHAR(6),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Specimen (The physical sample)
CREATE TABLE IF NOT EXISTS public.fhir_specimen (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.fhir_service_request(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('available', 'unavailable', 'unsatisfactory', 'entered-in-error')),
    type_text TEXT NOT NULL,
    collection_collected_datetime TIMESTAMP WITH TIME ZONE,
    collection_collector_id UUID REFERENCES public.lab_roles(id) ON DELETE SET NULL,
    container_barcode TEXT UNIQUE,
    custody_chain_log JSONB DEFAULT '[]'::jsonb, 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- DiagnosticReport (Links to source PDF and groups Observations)
CREATE TABLE IF NOT EXISTS public.fhir_diagnostic_report (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    based_on_request_id UUID REFERENCES public.fhir_service_request(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('registered', 'partial', 'preliminary', 'final', 'amended', 'corrected', 'appended', 'cancelled', 'entered-in-error', 'unknown')),
    category TEXT DEFAULT 'LAB',
    patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    performer_center_id UUID REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
    issued TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    source_pdf_url TEXT,
    human_review_required BOOLEAN DEFAULT false,
    human_review_status TEXT CHECK (human_review_status IN ('pending', 'approved', 'rejected')),
    ai_metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Observation (Analyte result)
CREATE TABLE IF NOT EXISTS public.fhir_observation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES public.fhir_diagnostic_report(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('registered', 'preliminary', 'final', 'amended', 'corrected', 'cancelled', 'entered-in-error', 'unknown')),
    code_loinc TEXT REFERENCES public.loinc_codes(code) ON DELETE SET NULL,
    code_text TEXT NOT NULL,
    value_quantity NUMERIC,
    value_string TEXT,
    unit_ucum TEXT REFERENCES public.ucum_units(code) ON DELETE SET NULL,
    unit_original TEXT,
    interpretation TEXT CHECK (interpretation IN ('N', 'A', 'H', 'L', 'HH', 'LL', 'U')),
    reference_range_low NUMERIC,
    reference_range_high NUMERIC,
    reference_range_text TEXT,
    issued TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- CommunicationRequest (Alerts)
CREATE TABLE IF NOT EXISTS public.fhir_communication_request (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown')),
    priority TEXT NOT NULL CHECK (priority IN ('routine', 'urgent', 'asap', 'stat')),
    subject_patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    recipient_doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    payload_content_string TEXT NOT NULL,
    about_observation_id UUID REFERENCES public.fhir_observation(id) ON DELETE CASCADE,
    requires_acknowledgement BOOLEAN DEFAULT false,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    escalation_triggered BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.loinc_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ucum_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.critical_values_table ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fhir_service_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fhir_task ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fhir_specimen ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fhir_diagnostic_report ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fhir_observation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fhir_communication_request ENABLE ROW LEVEL SECURITY;

-- General Data Access Policies (Basic)
CREATE POLICY "Public read loinc" ON public.loinc_codes FOR SELECT USING (true);
CREATE POLICY "Public read ucum" ON public.ucum_units FOR SELECT USING (true);
CREATE POLICY "Public read critical_values" ON public.critical_values_table FOR SELECT USING (true);

CREATE POLICY "Patients view own SR" ON public.fhir_service_request FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "Patients view own Task" ON public.fhir_task FOR SELECT USING (auth.uid() = for_patient_id);
CREATE POLICY "Patients view own Specimen" ON public.fhir_specimen FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "Patients view own Report" ON public.fhir_diagnostic_report FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "Patients view own Obs" ON public.fhir_observation FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Patients insert own SR" ON public.fhir_service_request FOR INSERT WITH CHECK (auth.uid() = patient_id);
CREATE POLICY "Patients insert own Task" ON public.fhir_task FOR INSERT WITH CHECK (auth.uid() = for_patient_id);

-- Admins and Phlebotomists
CREATE POLICY "Lab staff access all reports" ON public.fhir_diagnostic_report FOR ALL USING (
    EXISTS (SELECT 1 FROM public.lab_roles r WHERE r.center_id = performer_center_id AND r.user_id = auth.uid())
);
CREATE POLICY "Lab staff access all obs" ON public.fhir_observation FOR ALL USING (
    EXISTS (SELECT 1 FROM public.fhir_diagnostic_report r JOIN public.lab_roles lr ON r.performer_center_id = lr.center_id WHERE r.id = report_id AND lr.user_id = auth.uid())
);
CREATE POLICY "Phleb view assigned tasks" ON public.fhir_task FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lab_roles r WHERE r.id = owner_phlebotomist_id AND r.user_id = auth.uid())
);
CREATE POLICY "Phleb update assigned tasks" ON public.fhir_task FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.lab_roles r WHERE r.id = owner_phlebotomist_id AND r.user_id = auth.uid())
);
CREATE POLICY "Lab Admin access tasks" ON public.fhir_task FOR ALL USING (
    EXISTS (SELECT 1 FROM public.fhir_service_request sr JOIN public.lab_roles lr ON sr.performer_center_id = lr.center_id WHERE sr.id = based_on_request_id AND lr.role_type = 'lab_admin' AND lr.user_id = auth.uid())
);
CREATE POLICY "Lab Admin access specimen" ON public.fhir_specimen FOR ALL USING (
    EXISTS (SELECT 1 FROM public.fhir_service_request sr JOIN public.lab_roles lr ON sr.performer_center_id = lr.center_id WHERE sr.id = request_id AND lr.role_type = 'lab_admin' AND lr.user_id = auth.uid())
);
