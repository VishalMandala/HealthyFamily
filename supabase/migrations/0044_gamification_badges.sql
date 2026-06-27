-- ==========================================
-- 0044_gamification_badges.sql
-- Add gamification tables for medication streaks and badges
-- ==========================================

-- 1. Adherence Streaks
CREATE TABLE public.adherence_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_logged_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.adherence_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view family streaks" ON public.adherence_streaks FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp
    JOIN public.family_members fm ON pp.family_id = fm.family_id
    WHERE pp.id = public.adherence_streaks.profile_id AND fm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update family streaks" ON public.adherence_streaks FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp
    JOIN public.family_members fm ON pp.family_id = fm.family_id
    WHERE pp.id = public.adherence_streaks.profile_id AND fm.user_id = auth.uid()
  )
);

-- 2. Badges Dictionary
CREATE TABLE public.badges (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_name TEXT NOT NULL
);

-- Enable RLS
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read badges" ON public.badges FOR SELECT USING (true);

-- Insert Default Badges
INSERT INTO public.badges (id, name, description, icon_name) VALUES
('3_day_streak', 'On a Roll', 'Logged medications for 3 days consecutively', 'Flame'),
('7_day_streak', 'Perfect Week', 'Logged medications for a full week', 'Award'),
('early_bird', 'Early Bird', 'Logged morning medications before 9 AM', 'Sun')
ON CONFLICT (id) DO NOTHING;

-- 3. Earned Badges
CREATE TABLE public.earned_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE NOT NULL,
  badge_id TEXT REFERENCES public.badges(id) ON DELETE CASCADE NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(profile_id, badge_id)
);

-- Enable RLS
ALTER TABLE public.earned_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view family badges" ON public.earned_badges FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp
    JOIN public.family_members fm ON pp.family_id = fm.family_id
    WHERE pp.id = public.earned_badges.profile_id AND fm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert family badges" ON public.earned_badges FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.patient_profiles pp
    JOIN public.family_members fm ON pp.family_id = fm.family_id
    WHERE pp.id = public.earned_badges.profile_id AND fm.user_id = auth.uid()
  )
);

-- Add helper function to update streak when a medication is logged
CREATE OR REPLACE FUNCTION public.handle_medication_streak_update()
RETURNS TRIGGER AS $$
DECLARE
  v_last_logged DATE;
  v_current_streak INTEGER;
  v_longest_streak INTEGER;
BEGIN
  -- Only trigger on 'taken'
  IF NEW.status = 'taken' THEN
    -- Get current streak data, or initialize if none
    SELECT last_logged_date, current_streak, longest_streak 
    INTO v_last_logged, v_current_streak, v_longest_streak
    FROM public.adherence_streaks WHERE profile_id = NEW.profile_id;

    IF NOT FOUND THEN
      -- Create initial streak record
      INSERT INTO public.adherence_streaks (profile_id, current_streak, longest_streak, last_logged_date)
      VALUES (NEW.profile_id, 1, 1, NEW.date);
    ELSE
      -- If same day, don't increment
      IF v_last_logged = NEW.date THEN
        RETURN NEW;
      END IF;

      -- If next day, increment
      IF v_last_logged = NEW.date - INTERVAL '1 day' THEN
        v_current_streak := v_current_streak + 1;
        IF v_current_streak > v_longest_streak THEN
          v_longest_streak := v_current_streak;
        END IF;
      -- If missed a day, reset streak to 1
      ELSIF v_last_logged < NEW.date - INTERVAL '1 day' THEN
        v_current_streak := 1;
      END IF;

      UPDATE public.adherence_streaks 
      SET current_streak = v_current_streak,
          longest_streak = v_longest_streak,
          last_logged_date = NEW.date,
          updated_at = NOW()
      WHERE profile_id = NEW.profile_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- In HealthyFamily, medication logs might be saved to `medication_logs` (or `medication_doses` from 0003). 
-- Let's check which table exists and add trigger. `medication_logs` was created in 0001, `medication_doses` in 0003. 
-- Wait, the codebase uses `medication_logs` table (from store code: await supabase.from('medication_logs').insert(...)).
-- Let's attach it to `medication_logs`.
DROP TRIGGER IF EXISTS update_streak_on_med_log ON public.medication_logs;
CREATE TRIGGER update_streak_on_med_log
  AFTER INSERT ON public.medication_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_medication_streak_update();
