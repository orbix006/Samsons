-- Samson Music Academy — Non-destructive Social Media Management Schema
-- Adds `public.social_links` with strict admin-only write RLS while allowing
-- public reads only for active social channels. Does not modify existing tables.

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

CREATE INDEX IF NOT EXISTS idx_social_links_active_order
  ON public.social_links (is_active, display_order ASC);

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
