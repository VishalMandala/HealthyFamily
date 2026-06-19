-- ==========================================
-- 0022_doctor_patient_rls.sql
-- Doctor Platform Phase 2: Appointments & Patient Access
-- ==========================================

-- ── 1. Modify Appointments Table ────────────────────────────

-- Add platform_doctor_id to link appointments directly to a registered doctor
ALTER TABLE public.appointments 
ADD COLUMN IF NOT EXISTS platform_doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL;

-- ── 2. Doctor Access to Appointments ────────────────────────

-- Doctors can see their own appointments
CREATE POLICY "Doctors can read their appointments" ON public.appointments
  FOR SELECT USING (
    platform_doctor_id IN (
      SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    )
  );

-- Doctors can update their own appointments (e.g. change status, add notes)
CREATE POLICY "Doctors can update their appointments" ON public.appointments
  FOR UPDATE USING (
    platform_doctor_id IN (
      SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
    )
  );

-- ── 3. Doctor Access to Patient Profiles ────────────────────

-- Doctors can read patient profiles if they are linked to the patient's family
CREATE POLICY "Doctors can read linked patient profiles" ON public.patient_profiles
  FOR SELECT USING (
    family_id IN (
      SELECT family_id FROM public.family_doctors 
      WHERE status = 'active' AND doctor_id IN (
        SELECT id FROM public.doctors WHERE auth_user_id = auth.uid()
      )
    )
  );

-- Enable realtime for appointments and patient profiles
-- (assuming already enabled, but adding just in case)
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
