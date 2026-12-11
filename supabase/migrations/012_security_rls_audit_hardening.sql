-- Samson Music Academy — Non-destructive Security & RPC Hardening Migration
-- Restricts SECURITY DEFINER visitor analytics RPC execution so anonymous clients
-- cannot directly invoke analytics writes or purge operations outside server routes.

-- 1. Restrict visitor tracking write RPC to service_role only (`/api/track`)
REVOKE EXECUTE ON FUNCTION public.record_unique_visit(TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.record_unique_visit(TEXT, TEXT)
  TO service_role;

-- 2. Enforce admin verification inside cleanup RPC and revoke public/anon execution
CREATE OR REPLACE FUNCTION public.purge_expired_visitor_analytics()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  IF COALESCE(current_setting('role', TRUE), '') <> 'service_role'
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin authorization required.'
      USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.visitor_analytics
  WHERE expires_at < timezone('utc', now());

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.purge_expired_visitor_analytics()
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.purge_expired_visitor_analytics()
  TO authenticated, service_role;
