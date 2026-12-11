-- Samson Music Academy — Non-destructive Admin Profile Avatar & Website Logo Migration
-- Adds `avatar_url` on `public.profiles` and `logo_url` on `public.site_settings`,
-- while strengthening profile UPDATE RLS so non-admins can never self-escalate roles.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS logo_url TEXT;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Restrict non-admin users from modifying their own `role` column if updating own profile
DROP POLICY IF EXISTS "Users can update own non-role profile fields" ON public.profiles;
CREATE POLICY "Users can update own non-role profile fields"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (
      SELECT p.role
      FROM public.profiles p
      WHERE p.id = auth.uid()
    )
  );
