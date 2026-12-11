-- Samson Music Academy — Enterprise Dashboard Analytics & Visitor Tracking Migration
-- Non-destructive upgrade extending `visitor_analytics`, adding optimized indexes on
-- `profiles` and `studio_items`, and providing a single admin-gated PostgreSQL RPC
-- (`get_dashboard_analytics_summary`) for server-side aggregation without exposing PII.

-- 1. Extend `visitor_analytics` cleanly for session & consent metadata
ALTER TABLE public.visitor_analytics
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS consent_status TEXT NOT NULL DEFAULT 'essential';

-- Ensure `profiles` has a `created_at` index for fast registration analytics grouping
CREATE INDEX IF NOT EXISTS idx_profiles_created_at
  ON public.profiles (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_studio_items_is_active
  ON public.studio_items (is_active);

-- 2. Upgrade unique visit RPC to store optional hashed session identifier & consent mode
CREATE OR REPLACE FUNCTION public.record_unique_visit(
  p_visitor_hash TEXT,
  p_path TEXT DEFAULT '/',
  p_session_id TEXT DEFAULT NULL,
  p_consent_status TEXT DEFAULT 'essential'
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
    session_id,
    consent_status,
    expires_at
  )
  VALUES (
    p_visitor_hash,
    v_today,
    timezone('utc', now()),
    timezone('utc', now()),
    1,
    p_path,
    p_session_id,
    COALESCE(NULLIF(trim(p_consent_status), ''), 'essential'),
    timezone('utc', now()) + INTERVAL '90 days'
  )
  ON CONFLICT (visitor_hash, visit_date)
  DO UPDATE SET
    last_seen_at = timezone('utc', now()),
    page_views = public.visitor_analytics.page_views + 1,
    last_path = COALESCE(EXCLUDED.last_path, public.visitor_analytics.last_path),
    session_id = COALESCE(EXCLUDED.session_id, public.visitor_analytics.session_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_unique_visit(TEXT, TEXT, TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_unique_visit(TEXT, TEXT, TEXT, TEXT)
  TO service_role;

-- 3. Server-side aggregated dashboard analytics RPC (returns ONLY counts & daily buckets; zero PII)
CREATE OR REPLACE FUNCTION public.get_dashboard_analytics_summary(
  p_traffic_start DATE,
  p_traffic_end DATE,
  p_enquiry_start DATE,
  p_enquiry_end DATE,
  p_reg_start DATE,
  p_reg_end DATE
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_month_start DATE := date_trunc('month', v_now)::date;
  v_prev_month_start DATE := (date_trunc('month', v_now) - INTERVAL '1 month')::date;
  v_prev_month_end DATE := (date_trunc('month', v_now) - INTERVAL '1 day')::date;

  v_active_events BIGINT;
  v_total_leads BIGINT;
  v_leads_this_month BIGINT;
  v_leads_prev_month BIGINT;
  v_total_visitors BIGINT;
  v_visitors_this_month BIGINT;
  v_visitors_prev_month BIGINT;
  v_total_users BIGINT;
  v_users_this_month BIGINT;
  v_users_prev_month BIGINT;

  v_traffic_series JSONB;
  v_enquiry_series JSONB;
  v_reg_series JSONB;
BEGIN
  IF COALESCE(current_setting('role', TRUE), '') <> 'service_role'
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator authorization required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*) INTO v_active_events
  FROM public.studio_items
  WHERE is_active = TRUE;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'UTC')::date >= v_month_start),
    COUNT(*) FILTER (
      WHERE (created_at AT TIME ZONE 'UTC')::date >= v_prev_month_start
        AND (created_at AT TIME ZONE 'UTC')::date <= v_prev_month_end
    )
  INTO v_total_leads, v_leads_this_month, v_leads_prev_month
  FROM public.leads;

  SELECT
    COUNT(DISTINCT visitor_hash),
    COUNT(DISTINCT visitor_hash) FILTER (WHERE visit_date >= v_month_start),
    COUNT(DISTINCT visitor_hash) FILTER (
      WHERE visit_date >= v_prev_month_start
        AND visit_date <= v_prev_month_end
    )
  INTO v_total_visitors, v_visitors_this_month, v_visitors_prev_month
  FROM public.visitor_analytics;

  SELECT
    COUNT(DISTINCT id),
    COUNT(DISTINCT id) FILTER (WHERE (created_at AT TIME ZONE 'UTC')::date >= v_month_start),
    COUNT(DISTINCT id) FILTER (
      WHERE (created_at AT TIME ZONE 'UTC')::date >= v_prev_month_start
        AND (created_at AT TIME ZONE 'UTC')::date <= v_prev_month_end
    )
  INTO v_total_users, v_users_this_month, v_users_prev_month
  FROM public.profiles;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'day', to_char(gs::date, 'YYYY-MM-DD'),
        'count', COALESCE(v.cnt, 0)
      )
      ORDER BY gs
    ),
    '[]'::jsonb
  )
  INTO v_traffic_series
  FROM generate_series(p_traffic_start, p_traffic_end, INTERVAL '1 day') AS gs
  LEFT JOIN (
    SELECT visit_date, COUNT(DISTINCT visitor_hash) AS cnt
    FROM public.visitor_analytics
    WHERE visit_date BETWEEN p_traffic_start AND p_traffic_end
    GROUP BY visit_date
  ) v ON v.visit_date = gs::date;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'day', to_char(gs::date, 'YYYY-MM-DD'),
        'count', COALESCE(l.cnt, 0)
      )
      ORDER BY gs
    ),
    '[]'::jsonb
  )
  INTO v_enquiry_series
  FROM generate_series(p_enquiry_start, p_enquiry_end, INTERVAL '1 day') AS gs
  LEFT JOIN (
    SELECT (created_at AT TIME ZONE 'UTC')::date AS d, COUNT(*) AS cnt
    FROM public.leads
    WHERE COALESCE(lead_source, 'form') = 'form'
      AND (created_at AT TIME ZONE 'UTC')::date BETWEEN p_enquiry_start AND p_enquiry_end
    GROUP BY (created_at AT TIME ZONE 'UTC')::date
  ) l ON l.d = gs::date;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'day', to_char(gs::date, 'YYYY-MM-DD'),
        'count', COALESCE(p.cnt, 0)
      )
      ORDER BY gs
    ),
    '[]'::jsonb
  )
  INTO v_reg_series
  FROM generate_series(p_reg_start, p_reg_end, INTERVAL '1 day') AS gs
  LEFT JOIN (
    SELECT (created_at AT TIME ZONE 'UTC')::date AS d, COUNT(DISTINCT id) AS cnt
    FROM public.profiles
    WHERE (created_at AT TIME ZONE 'UTC')::date BETWEEN p_reg_start AND p_reg_end
    GROUP BY (created_at AT TIME ZONE 'UTC')::date
  ) p ON p.d = gs::date;

  RETURN jsonb_build_object(
    'active_events', COALESCE(v_active_events, 0),
    'total_leads', COALESCE(v_total_leads, 0),
    'leads_this_month', COALESCE(v_leads_this_month, 0),
    'leads_prev_month', COALESCE(v_leads_prev_month, 0),
    'total_visitors', COALESCE(v_total_visitors, 0),
    'visitors_this_month', COALESCE(v_visitors_this_month, 0),
    'visitors_prev_month', COALESCE(v_visitors_prev_month, 0),
    'total_users', COALESCE(v_total_users, 0),
    'users_this_month', COALESCE(v_users_this_month, 0),
    'users_prev_month', COALESCE(v_users_prev_month, 0),
    'traffic_series', v_traffic_series,
    'enquiry_series', v_enquiry_series,
    'registration_series', v_reg_series
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_dashboard_analytics_summary(DATE, DATE, DATE, DATE, DATE, DATE)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_analytics_summary(DATE, DATE, DATE, DATE, DATE, DATE)
  TO authenticated, service_role;
