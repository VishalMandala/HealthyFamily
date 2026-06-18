-- ==========================================
-- 0001_initial_schema.sql
-- Core HealthFamily Schema Foundation
-- ==========================================

-- Clean up existing tables and types to avoid "already exists" errors during initial setup
DROP TABLE IF EXISTS public.patient_profiles CASCADE;
DROP TABLE IF EXISTS public.family_invites CASCADE;
DROP TABLE IF EXISTS public.family_members CASCADE;
DROP TABLE IF EXISTS public.families CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

DROP TYPE IF EXISTS public.family_role CASCADE;
DROP TYPE IF EXISTS public.invite_status CASCADE;
DROP TYPE IF EXISTS public.gender_type CASCADE;

-- 1. Custom Enums
CREATE TYPE public.family_role AS ENUM ('owner', 'admin', 'caregiver', 'patient');
CREATE TYPE public.invite_status AS ENUM ('pending', 'accepted', 'declined', 'expired');
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other', 'prefer-not-to-say');

-- 2. Users table (mirrors auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Trigger to sync auth.users to public.users automatically upon signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, name, avatar_url)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- 3. Families table
CREATE TABLE public.families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  invite_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 4. Family Members
CREATE TABLE public.family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  role public.family_role NOT NULL DEFAULT 'patient',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(family_id, user_id)
);

-- 5. Family Invites
CREATE TABLE public.family_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  inviter_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  email TEXT,
  role public.family_role NOT NULL DEFAULT 'caregiver',
  token TEXT UNIQUE NOT NULL,
  status public.invite_status DEFAULT 'pending' NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 6. Patient Profiles
CREATE TABLE public.patient_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender public.gender_type NOT NULL,
  blood_group TEXT NOT NULL,
  avatar_url TEXT,
  emergency_contacts JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ==========================================
-- Row Level Security (RLS) Policies
-- ==========================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;

-- Users
CREATE POLICY "Users can read own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Families
CREATE POLICY "Users can read families they belong to" ON public.families FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.family_members WHERE family_id = public.families.id AND user_id = auth.uid()));

-- Family Members
CREATE POLICY "Users can read family members" ON public.family_members FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.family_members fm WHERE fm.family_id = public.family_members.family_id AND fm.user_id = auth.uid()));

-- Family Invites
CREATE POLICY "Anyone can read an invite (filtered by token)" ON public.family_invites FOR SELECT USING (true);
CREATE POLICY "Admins can insert invites" ON public.family_invites FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.family_members WHERE family_id = public.family_invites.family_id AND user_id = auth.uid() AND role IN ('owner', 'admin'))
);
CREATE POLICY "Admins can update invites" ON public.family_invites FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.family_members WHERE family_id = public.family_invites.family_id AND user_id = auth.uid() AND role IN ('owner', 'admin'))
);

-- Patient Profiles
CREATE POLICY "Users can read patient profiles in their family" ON public.patient_profiles FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.family_members WHERE family_id = public.patient_profiles.family_id AND user_id = auth.uid()));
CREATE POLICY "Admins can insert patient profiles" ON public.patient_profiles FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.family_members WHERE family_id = public.patient_profiles.family_id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'caregiver'))
);
CREATE POLICY "Admins can update patient profiles" ON public.patient_profiles FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.family_members WHERE family_id = public.patient_profiles.family_id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'caregiver'))
);
