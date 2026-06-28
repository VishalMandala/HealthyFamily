-- ==========================================
-- 0052_gamification_and_symptoms.sql
-- Update gamification triggers and add provider badge flags
-- ==========================================

-- 1. Add is_top_rated flags to providers
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS is_top_rated BOOLEAN DEFAULT false;
ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS is_top_rated BOOLEAN DEFAULT false;

-- 2. Update streak trigger to award badges automatically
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
      v_current_streak := 1;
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

    -- Award badges based on new streak
    IF v_current_streak >= 3 THEN
      INSERT INTO public.earned_badges (profile_id, badge_id)
      VALUES (NEW.profile_id, '3_day_streak')
      ON CONFLICT (profile_id, badge_id) DO NOTHING;
    END IF;
    
    IF v_current_streak >= 7 THEN
      INSERT INTO public.earned_badges (profile_id, badge_id)
      VALUES (NEW.profile_id, '7_day_streak')
      ON CONFLICT (profile_id, badge_id) DO NOTHING;
    END IF;

  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
