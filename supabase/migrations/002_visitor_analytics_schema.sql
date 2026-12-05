-- Samson Music Academy — Privacy-Safe Visitor Analytics Schema & Retention Policy
-- Safe to run on your existing Supabase project (`CREATE TABLE IF NOT EXISTS`).
-- Never stores raw IP addresses: stores only an irreversible server-salted SHA-256 digest.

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

CREATE INDEX IF NOT EXISTS idx_visitor_analytics_first_seen_at
  ON public.visitor_analytics (first_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_analytics_expires_at
  ON public.visitor_analytics (expires_at);

ALTER TABLE public.visitor_analytics ENABLE ROW LEVEL SECURITY;

-- Strictly admin-only read access; writes happen server-side via Service Role / RPC.
DROP POLICY IF EXISTS "Admins can view visitor analytics" ON public.visitor_analytics;
CREATE POLICY "Admins can view visitor analytics"
  ON public.visitor_analytics FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete expired visitor analytics" ON public.visitor_analytics;
CREATE POLICY "Admins can delete expired visitor analytics"
  ON public.visitor_analytics FOR DELETE
  USING (public.is_admin());

-- Idempotent daily upsert so repeated page refreshes do not create duplicate unique visitors.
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

-- Retention cleanup helper (90-day privacy retention window by default).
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
