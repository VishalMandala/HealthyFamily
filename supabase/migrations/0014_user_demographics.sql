-- ==========================================
-- 0014_user_demographics.sql
-- Add detailed demographics to the users table
-- ==========================================

-- Add new columns
ALTER TABLE public.users 
  ADD COLUMN first_name TEXT,
  ADD COLUMN last_name TEXT,
  ADD COLUMN middle_name TEXT,
  ADD COLUMN dob DATE,
  ADD COLUMN gender public.gender_type;

-- Update existing rows (extract from old 'name' column if it exists)
UPDATE public.users 
SET 
  first_name = COALESCE(split_part(name, ' ', 1), 'Unknown'),
  last_name = COALESCE(nullif(array_to_string((string_to_array(name, ' '))[2:], ' '), ''), 'Unknown');

-- Enforce constraints
ALTER TABLE public.users ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE public.users ALTER COLUMN last_name SET NOT NULL;

-- Drop old name column
ALTER TABLE public.users DROP COLUMN name;

-- Update the handle_new_user trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, first_name, last_name, middle_name, dob, gender, avatar_url)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'first_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'last_name', 'User'),
    new.raw_user_meta_data->>'middle_name',
    (new.raw_user_meta_data->>'dob')::DATE,
    (new.raw_user_meta_data->>'gender')::public.gender_type,
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
