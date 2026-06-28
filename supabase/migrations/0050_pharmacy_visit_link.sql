-- ==========================================
-- 0050_pharmacy_visit_link.sql
-- Add link between pharmacy orders and doctor visits
-- ==========================================

ALTER TABLE public.pharmacy_orders 
ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.visits(id) ON DELETE CASCADE;

-- Update RLS policies for pharmacy orders to ensure patients can see orders they forwarded
-- (Even if they just created it, the patient_profile_id is theirs, which is already handled, but let's make sure).

-- Currently, there's no explicit policy in 0048 for patients creating orders.
-- Let's add policies for Patient to Insert and Select their own pharmacy orders.

CREATE POLICY "Patients can view orders for their family profiles"
    ON public.pharmacy_orders FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.patient_profiles pp
            JOIN public.family_members fm ON pp.family_id = fm.family_id
            WHERE pp.id = public.pharmacy_orders.patient_profile_id 
            AND fm.user_id = auth.uid()
        )
    );

CREATE POLICY "Patients can insert orders for their family profiles"
    ON public.pharmacy_orders FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.patient_profiles pp
            JOIN public.family_members fm ON pp.family_id = fm.family_id
            WHERE pp.id = public.pharmacy_orders.patient_profile_id 
            AND fm.user_id = auth.uid()
        )
    );
