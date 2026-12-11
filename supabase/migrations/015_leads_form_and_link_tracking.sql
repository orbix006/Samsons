-- Samson Music Academy — Form & Link Leads Tracking System Migration
-- Non-destructive migration extending `public.leads` to store both full Form leads
-- (Contact Us, Popup, Event Inquiry) and minimal Link leads (tracked external
-- booking/inquiry clicks with visitor consent), while preserving all existing records.

-- 1. Allow optional fields for Link leads (`name` and `phone` optional; legacy class fields optional)
ALTER TABLE public.leads
  ALTER COLUMN name DROP NOT NULL,
  ALTER COLUMN phone DROP NOT NULL,
  ALTER COLUMN instrument DROP NOT NULL,
  ALTER COLUMN preferred DROP NOT NULL,
  ALTER COLUMN location DROP NOT NULL;

-- Replace strict NOT NULL preference check with nullable-safe check
ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS leads_preferred_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_preferred_check
  CHECK (preferred IS NULL OR preferred IN ('offline', 'online'));

-- 2. Add Form/Link source categorization & Event tracking fields
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS lead_source TEXT NOT NULL DEFAULT 'form',
  ADD COLUMN IF NOT EXISTS event_type TEXT,
  ADD COLUMN IF NOT EXISTS event_name TEXT,
  ADD COLUMN IF NOT EXISTS event_date DATE,
  ADD COLUMN IF NOT EXISTS destination_url TEXT;

ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS leads_lead_source_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_lead_source_check
  CHECK (lead_source IN ('form', 'link'));

-- Ensure `email` stays non-empty
ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS leads_email_non_empty_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_email_non_empty_check
  CHECK (length(trim(email)) >= 3);

-- Backfill existing records so historical inquiries categorize cleanly as `form`
UPDATE public.leads
SET lead_source = 'form'
WHERE lead_source IS NULL;

UPDATE public.leads
SET event_type = instrument
WHERE event_type IS NULL AND instrument IS NOT NULL AND length(trim(instrument)) > 0;

CREATE INDEX IF NOT EXISTS idx_leads_lead_source_created
  ON public.leads (lead_source, created_at DESC);

-- 3. Harden RLS & Permissions
-- Only authorized admins can SELECT, UPDATE, or DELETE existing leads.
-- Public visitors can INSERT new leads through validated backend operations,
-- without ever being able to read existing leads.
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.leads FROM anon;
GRANT INSERT ON public.leads TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;

DROP POLICY IF EXISTS "Admins can select leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can insert leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can update leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can delete leads" ON public.leads;
DROP POLICY IF EXISTS "Public can submit leads" ON public.leads;

CREATE POLICY "Public can submit leads"
  ON public.leads FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND lead_source IN ('form', 'link')
    AND length(trim(email)) >= 3
  );

CREATE POLICY "Admins can select leads"
  ON public.leads FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can update leads"
  ON public.leads FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete leads"
  ON public.leads FOR DELETE
  TO authenticated
  USING (public.is_admin());
