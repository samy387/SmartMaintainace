-- ============================================================
-- COMPLETE DATABASE FIX — Run in Supabase SQL Editor
-- Project: Industrial AI Predictive Maintenance Platform
-- ============================================================

-- 1. Create profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  role          TEXT DEFAULT 'Operator',
  full_name     TEXT DEFAULT '',
  phone_number  TEXT DEFAULT '',
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- 2. Add missing columns if they weren't there before
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS full_name    TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone_number TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_at   TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS email        TEXT;

-- 3. Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 4. Drop old conflicting policies first (to avoid duplicates)
DROP POLICY IF EXISTS "Service role full access"   ON profiles;
DROP POLICY IF EXISTS "Users read own profile"     ON profiles;
DROP POLICY IF EXISTS "Enable all for service role" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- 5. Re-create policies cleanly
-- Service role (used by backend) can do everything
CREATE POLICY "Service role full access"
  ON profiles FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Authenticated users can read their own profile
CREATE POLICY "Users read own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Authenticated users can update their own profile
CREATE POLICY "Users update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 6. Drop the old auto-profile trigger if it exists (prevents duplicate insert)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;

-- 7. Verify the table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
