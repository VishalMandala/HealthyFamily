-- Milestone Achievements Table

CREATE TABLE IF NOT EXISTS public.milestone_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  milestone_key TEXT NOT NULL,
  achieved_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (profile_id, milestone_key)
);

ALTER TABLE public.milestone_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their family's milestones" ON public.milestone_achievements
  FOR SELECT USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert milestones for their family" ON public.milestone_achievements
  FOR INSERT WITH CHECK (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete their family's milestones" ON public.milestone_achievements
  FOR DELETE USING (
    profile_id IN (
      SELECT id FROM public.patient_profiles WHERE family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
      )
    )
  );
