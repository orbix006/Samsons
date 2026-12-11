-- Samson Music Academy — Additive Admin & CMS Schema
-- Safe to run on your existing Supabase project (`CREATE TABLE IF NOT EXISTS`,
-- non-destructive policies). Review before executing in the Supabase SQL Editor.

-- 1. User Profiles & Role-Based Access Control
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'instructor', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage profiles" ON public.profiles;
CREATE POLICY "Admins can manage profiles"
  ON public.profiles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Auto-create profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- 2. Existing Content Tables (kept non-destructive if already created)
CREATE TABLE IF NOT EXISTS public.music_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_description TEXT,
  description TEXT,
  images TEXT[],
  category TEXT,
  instructor_name TEXT,
  instrument_name TEXT,
  instrument_description TEXT,
  instrument_image TEXT,
  instrument_info TEXT,
  duration TEXT,
  schedule TEXT,
  pricing TEXT,
  enrollment_status TEXT NOT NULL DEFAULT 'open' CHECK (enrollment_status IN ('open', 'waitlist', 'full', 'closed')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.music_classes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active music classes" ON public.music_classes;
CREATE POLICY "Public can view active music classes"
  ON public.music_classes FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage music classes" ON public.music_classes;
CREATE POLICY "Admins can manage music classes"
  ON public.music_classes FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TABLE IF NOT EXISTS public.studio_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  header TEXT NOT NULL,
  subheading TEXT,
  description TEXT,
  link TEXT,
  thumbnail_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.studio_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active studio items" ON public.studio_items;
CREATE POLICY "Public can view active studio items"
  ON public.studio_items FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage studio items" ON public.studio_items;
CREATE POLICY "Admins can manage studio items"
  ON public.studio_items FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Testimonials
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote TEXT NOT NULL,
  author_label TEXT NOT NULL,
  instrument TEXT NOT NULL,
  relationship TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active testimonials" ON public.testimonials;
CREATE POLICY "Public can view active testimonials"
  ON public.testimonials FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage testimonials" ON public.testimonials;
CREATE POLICY "Admins can manage testimonials"
  ON public.testimonials FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Student Enquiry Leads
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  instrument TEXT NOT NULL,
  preferred TEXT NOT NULL CHECK (preferred IN ('offline', 'online')),
  location TEXT NOT NULL,
  message TEXT,
  source TEXT NOT NULL DEFAULT 'contact_section',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'interested', 'trial_scheduled', 'converted', 'not_interested', 'closed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.leads FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;

DROP POLICY IF EXISTS "Admins can manage leads" ON public.leads;
CREATE POLICY "Admins can manage leads"
  ON public.leads FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Structured Website Content (Hero, About, Story Timeline)
CREATE TABLE IF NOT EXISTS public.site_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published site content" ON public.site_content;
CREATE POLICY "Public can view published site content"
  ON public.site_content FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage site content" ON public.site_content;
CREATE POLICY "Admins can manage site content"
  ON public.site_content FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. Singleton Contact & Academy Settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  academy_name TEXT NOT NULL DEFAULT 'Samson Music Academy',
  short_name TEXT NOT NULL DEFAULT 'Samson',
  site_description TEXT NOT NULL DEFAULT 'Personalized classical and contemporary music education in studio and online.',
  phone TEXT,
  email TEXT,
  address TEXT,
  whatsapp_number TEXT,
  whatsapp_greeting TEXT DEFAULT 'Hi! I came across your website and would like to know more about your services.',
  instagram_url TEXT,
  maps_url TEXT,
  enquiry_popup_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view site settings" ON public.site_settings;
CREATE POLICY "Public can view site settings"
  ON public.site_settings FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can manage site settings" ON public.site_settings;
CREATE POLICY "Admins can manage site settings"
  ON public.site_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.site_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- 7. Privacy-Safe Unique Visitor Analytics (90-day retention, hashed IPs only)
CREATE TABLE IF NOT EXISTS public.visitor_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_hash TEXT NOT NULL,
  visit_date DATE NOT NULL DEFAULT (timezone('utc', now()))::date,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  page_views INTEGER NOT NULL DEFAULT 1,
  last_path TEXT,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (timezone('utc', now()) + INTERVAL '90 days'),
  CONSTRAINT visitor_analytics_hash_date_unique UNIQUE (visitor_hash, visit_date)
);

CREATE INDEX IF NOT EXISTS idx_visitor_analytics_visit_date
  ON public.visitor_analytics (visit_date DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_analytics_expires_at
  ON public.visitor_analytics (expires_at);

ALTER TABLE public.visitor_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view visitor analytics" ON public.visitor_analytics;
CREATE POLICY "Admins can view visitor analytics"
  ON public.visitor_analytics FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete expired visitor analytics" ON public.visitor_analytics;
CREATE POLICY "Admins can delete expired visitor analytics"
  ON public.visitor_analytics FOR DELETE
  USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.record_unique_visit(
  p_visitor_hash TEXT,
  p_path TEXT DEFAULT '/'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (timezone('utc', now()))::date;
BEGIN
  INSERT INTO public.visitor_analytics (
    visitor_hash,
    visit_date,
    first_seen_at,
    last_seen_at,
    page_views,
    last_path,
    expires_at
  )
  VALUES (
    p_visitor_hash,
    v_today,
    timezone('utc', now()),
    timezone('utc', now()),
    1,
    p_path,
    timezone('utc', now()) + INTERVAL '90 days'
  )
  ON CONFLICT (visitor_hash, visit_date)
  DO UPDATE SET
    last_seen_at = timezone('utc', now()),
    page_views = public.visitor_analytics.page_views + 1,
    last_path = COALESCE(EXCLUDED.last_path, public.visitor_analytics.last_path);
END;
$$;

CREATE OR REPLACE FUNCTION public.purge_expired_visitor_analytics()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.visitor_analytics
  WHERE expires_at < timezone('utc', now());

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- 8. Social Media Management Links
CREATE TABLE IF NOT EXISTS public.social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL CHECK (
    platform IN (
      'instagram',
      'youtube',
      'facebook',
      'linkedin',
      'x',
      'spotify',
      'other'
    )
  ),
  label TEXT NOT NULL,
  handle TEXT,
  url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active social links" ON public.social_links;
CREATE POLICY "Public can view active social links"
  ON public.social_links FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage social links" ON public.social_links;
CREATE POLICY "Admins can manage social links"
  ON public.social_links FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
