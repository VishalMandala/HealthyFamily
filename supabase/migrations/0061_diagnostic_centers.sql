-- Diagnostic Centers Extension

-- 1. Diagnostic Centers
CREATE TABLE IF NOT EXISTS public.diagnostic_centers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    license_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Lab Tests Catalog
CREATE TABLE IF NOT EXISTS public.lab_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    center_id UUID REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    description TEXT,
    is_home_collection_available BOOLEAN DEFAULT true,
    turnaround_time_hours INTEGER DEFAULT 24,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. Lab Appointments
CREATE TABLE IF NOT EXISTS public.lab_appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    center_id UUID REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
    referring_doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    test_id UUID REFERENCES public.lab_tests(id) ON DELETE RESTRICT,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    collection_type TEXT NOT NULL DEFAULT 'center' CHECK (collection_type IN ('home', 'center')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'sample_collected', 'processing', 'completed', 'cancelled')),
    address_if_home TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. Lab Reports
CREATE TABLE IF NOT EXISTS public.lab_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES public.lab_appointments(id) ON DELETE CASCADE UNIQUE,
    patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    ai_parsed_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS
ALTER TABLE public.diagnostic_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;

-- Policies for Diagnostic Centers
CREATE POLICY "Anyone can view active diagnostic centers" ON public.diagnostic_centers
    FOR SELECT USING (status = 'active');

CREATE POLICY "Center admins can update their centers" ON public.diagnostic_centers
    FOR UPDATE USING (auth.uid() = admin_user_id);

CREATE POLICY "Center admins can insert centers" ON public.diagnostic_centers
    FOR INSERT WITH CHECK (auth.uid() = admin_user_id);

-- Policies for Lab Tests
CREATE POLICY "Anyone can view lab tests" ON public.lab_tests
    FOR SELECT USING (true);

CREATE POLICY "Center admins can manage lab tests" ON public.lab_tests
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.diagnostic_centers WHERE id = center_id AND admin_user_id = auth.uid())
    );

-- Policies for Lab Appointments
CREATE POLICY "Patients can view own appointments" ON public.lab_appointments
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert own appointments" ON public.lab_appointments
    FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Center admins can view and manage their appointments" ON public.lab_appointments
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.diagnostic_centers WHERE id = center_id AND admin_user_id = auth.uid())
    );

CREATE POLICY "Doctors can view appointments they referred" ON public.lab_appointments
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.doctors WHERE id = referring_doctor_id AND auth_user_id = auth.uid())
    );
    
CREATE POLICY "Doctors can create appointments for patients" ON public.lab_appointments
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.doctors WHERE id = referring_doctor_id AND auth_user_id = auth.uid())
    );

-- Policies for Lab Reports
CREATE POLICY "Patients can view own reports" ON public.lab_reports
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Center admins can manage reports" ON public.lab_reports
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.lab_appointments a JOIN public.diagnostic_centers c ON a.center_id = c.id WHERE a.id = appointment_id AND c.admin_user_id = auth.uid())
    );

CREATE POLICY "Doctors can view reports they referred" ON public.lab_reports
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.lab_appointments a JOIN public.doctors d ON a.referring_doctor_id = d.id WHERE a.id = appointment_id AND d.auth_user_id = auth.uid())
    );
