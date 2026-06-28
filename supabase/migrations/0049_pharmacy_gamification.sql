-- ==========================================
-- 0049_pharmacy_gamification.sql
-- Pharmacy Academy Gamification System
-- ==========================================

-- 1. Pharmacist Stats
CREATE TABLE IF NOT EXISTS public.pharmacist_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
    total_points INTEGER DEFAULT 0 NOT NULL,
    current_level INTEGER DEFAULT 1 NOT NULL,
    current_streak INTEGER DEFAULT 0 NOT NULL,
    last_played_date DATE,
    category_mastery JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Quiz Questions Bank
CREATE TABLE IF NOT EXISTS public.quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category TEXT NOT NULL,
    medication_name TEXT NOT NULL,
    question_text TEXT NOT NULL,
    options JSONB NOT NULL, -- Array of 4 strings
    correct_answer_index INTEGER NOT NULL,
    explanation TEXT NOT NULL,
    difficulty TEXT DEFAULT 'medium',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Pharmacy Badges Reference
CREATE TABLE IF NOT EXISTS public.pharmacy_badges (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    icon_name TEXT NOT NULL,
    points_required INTEGER DEFAULT 0
);

-- Insert Default Pharmacy Badges
INSERT INTO public.pharmacy_badges (id, name, description, icon_name, points_required) VALUES
('beginner_pharmacist', 'Beginner Pharmacist', 'Earned your first 100 points in the Academy', 'Award', 100),
('antibiotics_master', 'Antibiotics Master', 'Completed 10 questions correctly about antibiotics', 'Pill', 500),
('cardiology_expert', 'Cardiology Expert', 'Perfect score on cardiology medications', 'Heart', 1000),
('streak_7_days', 'Dedicated Scholar', 'Played for 7 consecutive days', 'Flame', 0)
ON CONFLICT (id) DO NOTHING;

-- 4. Earned Pharmacy Badges
CREATE TABLE IF NOT EXISTS public.earned_pharmacy_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    badge_id TEXT REFERENCES public.pharmacy_badges(id) ON DELETE CASCADE NOT NULL,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, badge_id)
);

-- RLS Policies
ALTER TABLE public.pharmacist_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.earned_pharmacy_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pharmacists can view their own stats"
    ON public.pharmacist_stats FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Pharmacists can update their own stats"
    ON public.pharmacist_stats FOR UPDATE
    USING (user_id = auth.uid());

CREATE POLICY "Pharmacists can insert their own stats"
    ON public.pharmacist_stats FOR INSERT
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can view quiz questions"
    ON public.quiz_questions FOR SELECT
    USING (true);

CREATE POLICY "Anyone can view pharmacy badges"
    ON public.pharmacy_badges FOR SELECT
    USING (true);

CREATE POLICY "Pharmacists can view their own badges"
    ON public.earned_pharmacy_badges FOR SELECT
    USING (user_id = auth.uid());
    
CREATE POLICY "Pharmacists can insert their own badges"
    ON public.earned_pharmacy_badges FOR INSERT
    WITH CHECK (user_id = auth.uid());

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_pharmacist_stats_modtime ON public.pharmacist_stats;
CREATE TRIGGER update_pharmacist_stats_modtime
    BEFORE UPDATE ON public.pharmacist_stats
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
