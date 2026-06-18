-- ============================================================
-- 0016_fitness_tracking.sql
-- Wellness & Fitness Integration Tables
-- ============================================================

-- Device Connections — Track linked wearables per profile
CREATE TABLE IF NOT EXISTS device_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN (
    'apple_health', 'whoop', 'garmin', 'fitbit', 'oura', 'google_fit', 'samsung_health', 'polar'
  )),
  provider_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disconnected', 'expired')),
  last_synced_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(profile_id, provider)
);

-- Fitness Daily — Aggregated daily metrics
CREATE TABLE IF NOT EXISTS fitness_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  steps INTEGER DEFAULT 0,
  calories_burned INTEGER DEFAULT 0,
  active_minutes INTEGER DEFAULT 0,
  distance_meters REAL DEFAULT 0,
  floors_climbed INTEGER DEFAULT 0,
  avg_heart_rate INTEGER,
  resting_heart_rate INTEGER,
  heart_rate_max INTEGER,
  hrv_avg REAL,
  spo2_avg REAL,
  stress_avg REAL,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(profile_id, date)
);

-- Sleep Sessions — Individual sleep records
CREATE TABLE IF NOT EXISTS sleep_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 0,
  deep_minutes INTEGER DEFAULT 0,
  light_minutes INTEGER DEFAULT 0,
  rem_minutes INTEGER DEFAULT 0,
  awake_minutes INTEGER DEFAULT 0,
  sleep_score INTEGER,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Workout Sessions — Individual exercises
CREATE TABLE IF NOT EXISTS workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN (
    'running', 'cycling', 'swimming', 'strength', 'yoga', 'walking', 'hiking', 'other'
  )),
  duration_minutes INTEGER DEFAULT 0,
  calories INTEGER DEFAULT 0,
  avg_heart_rate INTEGER,
  max_heart_rate INTEGER,
  distance_meters REAL,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Body Metrics — Weight / body composition
CREATE TABLE IF NOT EXISTS body_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  weight_kg REAL,
  body_fat_pct REAL,
  bmi REAL,
  muscle_mass_kg REAL,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(profile_id, date)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_fitness_daily_profile_date ON fitness_daily(profile_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_sleep_sessions_profile_date ON sleep_sessions(profile_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_workout_sessions_profile_date ON workout_sessions(profile_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_body_metrics_profile_date ON body_metrics(profile_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_device_connections_profile ON device_connections(profile_id);

-- RLS Policies
ALTER TABLE device_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_metrics ENABLE ROW LEVEL SECURITY;

-- RLS: Users can access fitness data for profiles in their family
CREATE POLICY "Family members can view device connections"
  ON device_connections FOR SELECT
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can manage device connections"
  ON device_connections FOR ALL
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can view fitness daily"
  ON fitness_daily FOR SELECT
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can view sleep sessions"
  ON sleep_sessions FOR SELECT
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can view workout sessions"
  ON workout_sessions FOR SELECT
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));

CREATE POLICY "Family members can view body metrics"
  ON body_metrics FOR SELECT
  USING (profile_id IN (
    SELECT p.id FROM patient_profiles p
    JOIN family_members fm ON fm.family_id = p.family_id
    WHERE fm.user_id = auth.uid()
  ));
