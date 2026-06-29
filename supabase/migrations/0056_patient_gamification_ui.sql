-- ==========================================
-- 0056_patient_gamification_ui.sql
-- Add explicit XP and Level tracking for patients
-- ==========================================

-- 1. Add columns to patient_profiles
ALTER TABLE public.patient_profiles
ADD COLUMN IF NOT EXISTS xp INTEGER DEFAULT 0 NOT NULL,
ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 1 NOT NULL;

-- 2. Create trigger function to automatically level up
CREATE OR REPLACE FUNCTION public.handle_patient_xp_update()
RETURNS TRIGGER AS $$
DECLARE
  new_level INTEGER;
BEGIN
  -- Simple leveling formula: Level 1 (0-99), Level 2 (100-299), Level 3 (300-599), Level 4 (600-999)...
  -- Level = floor(sqrt(xp / 100)) + 1 roughly. But let's use a simpler fixed ladder for now:
  IF NEW.xp >= 1000 THEN new_level := 5;
  ELSIF NEW.xp >= 500 THEN new_level := 4;
  ELSIF NEW.xp >= 250 THEN new_level := 3;
  ELSIF NEW.xp >= 100 THEN new_level := 2;
  ELSE new_level := 1;
  END IF;

  IF new_level > OLD.level THEN
    NEW.level := new_level;
    
    -- Insert a badge for hitting the level!
    INSERT INTO public.earned_badges (profile_id, badge_id)
    VALUES (NEW.id, 'level_' || new_level)
    ON CONFLICT (profile_id, badge_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Attach trigger
DROP TRIGGER IF EXISTS trg_patient_xp_update ON public.patient_profiles;
CREATE TRIGGER trg_patient_xp_update
  BEFORE UPDATE OF xp ON public.patient_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_patient_xp_update();

-- 4. Add Level badges to dictionary
INSERT INTO public.badges (id, name, description, icon_name) VALUES
('level_2', 'Level 2 Achieved', 'Reached 100 XP', 'Star'),
('level_3', 'Level 3 Achieved', 'Reached 250 XP', 'TrendingUp'),
('level_4', 'Level 4 Achieved', 'Reached 500 XP', 'Zap'),
('level_5', 'Level 5 Master', 'Reached 1000 XP', 'Crown')
ON CONFLICT (id) DO NOTHING;
