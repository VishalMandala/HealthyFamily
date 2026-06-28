-- ==========================================
-- 0048_pharmacy_integration.sql
-- Pharmacy Portal Integration
-- ==========================================

-- 1. Pharmacies Table
CREATE TABLE IF NOT EXISTS public.pharmacies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    contact_number TEXT,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL, -- Optional, if linked to a hospital
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Pharmacy Staff (Mapping Auth Users to Pharmacies)
CREATE TABLE IF NOT EXISTS public.pharmacy_staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_id UUID REFERENCES public.pharmacies(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role TEXT DEFAULT 'pharmacist' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(pharmacy_id, user_id)
);

-- 3. Pharmacy Orders
CREATE TABLE IF NOT EXISTS public.pharmacy_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    pharmacy_id UUID REFERENCES public.pharmacies(id) ON DELETE CASCADE NOT NULL,
    prescription_id UUID REFERENCES public.vault_documents(id) ON DELETE CASCADE,
    medication_id UUID REFERENCES public.medications(id) ON DELETE CASCADE, -- In case it's a refill for a specific med
    status TEXT NOT NULL DEFAULT 'pending_patient_approval' CHECK (status IN ('pending_patient_approval', 'sent_to_pharmacy', 'processing', 'ready_for_pickup', 'completed', 'cancelled')),
    billing_amount DECIMAL(10, 2),
    pharmacist_notes TEXT,
    collected_by_patient BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS Policies

ALTER TABLE public.pharmacies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_orders ENABLE ROW LEVEL SECURITY;

-- Everyone can view active pharmacies
CREATE POLICY "Anyone can view active pharmacies"
    ON public.pharmacies FOR SELECT
    USING (is_active = true);

-- Pharmacy staff can view their own assignment
CREATE POLICY "Staff can view their assignment"
    ON public.pharmacy_staff FOR SELECT
    USING (user_id = auth.uid());

-- Order Policies: 
-- Patients can view their own orders
CREATE POLICY "Patients can view their pharmacy orders"
    ON public.pharmacy_orders FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.patient_profiles
            WHERE patient_profiles.id = pharmacy_orders.patient_profile_id
            AND patient_profiles.family_id IN (
                SELECT family_id FROM public.users WHERE users.id = auth.uid()
            )
        )
    );

-- Patients can update their own orders (e.g. approve, mark collected)
CREATE POLICY "Patients can update their pharmacy orders"
    ON public.pharmacy_orders FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.patient_profiles
            WHERE patient_profiles.id = pharmacy_orders.patient_profile_id
            AND patient_profiles.family_id IN (
                SELECT family_id FROM public.users WHERE users.id = auth.uid()
            )
        )
    );

-- Doctors can create orders (send to pharmacy)
CREATE POLICY "Doctors can create pharmacy orders"
    ON public.pharmacy_orders FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.doctors WHERE doctors.auth_user_id = auth.uid()
        )
    );

-- Pharmacy Staff can view and update orders assigned to their pharmacy
CREATE POLICY "Pharmacy staff can view orders"
    ON public.pharmacy_orders FOR SELECT
    USING (
        pharmacy_id IN (
            SELECT pharmacy_id FROM public.pharmacy_staff WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Pharmacy staff can update orders"
    ON public.pharmacy_orders FOR UPDATE
    USING (
        pharmacy_id IN (
            SELECT pharmacy_id FROM public.pharmacy_staff WHERE user_id = auth.uid()
        )
    );
