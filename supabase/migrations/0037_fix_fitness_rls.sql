-- Fix missing INSERT/UPDATE/DELETE RLS policies for fitness tables

CREATE POLICY "Family members can manage fitness daily"
  ON fitness_daily FOR ALL
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can manage sleep sessions"
  ON sleep_sessions FOR ALL
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can manage workout sessions"
  ON workout_sessions FOR ALL
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

ALTER TABLE public.medications
ADD COLUMN reminders_enabled BOOLEAN DEFAULT false,
ADD COLUMN inventory JSONB;
