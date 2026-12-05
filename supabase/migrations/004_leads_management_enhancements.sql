-- Samson Music Academy — Non-destructive Leads Management & RLS Migration
-- Preserves all existing lead records, adds optional `message` support,
-- updates statuses cleanly (`new`, `contacted`, `interested`, `converted`, `closed`),
-- and hardens Supabase Row Level Security policies.

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS message TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'contact_section',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now());

-- Preserve any historical status labels by mapping them cleanly onto the new lifecycle
UPDATE public.leads SET status = 'converted' WHERE status = 'enrolled';
UPDATE public.leads SET status = 'closed' WHERE status = 'archived';

-- Replace any old status CHECK constraint safely
ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_status_check
  CHECK (status IN ('new', 'contacted', 'interested', 'converted', 'closed'));

CREATE INDEX IF NOT EXISTS idx_leads_created_at
  ON public.leads (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_leads_status
  ON public.leads (status);

CREATE INDEX IF NOT EXISTS idx_leads_instrument
  ON public.leads (instrument);

-- Hardened Row Level Security: protect all student/parent PII
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Prevent anonymous browser clients from directly reading or writing `leads`
REVOKE ALL ON public.leads FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;

DROP POLICY IF EXISTS "Admins can manage leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can select leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can insert leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can update leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can delete leads" ON public.leads;

CREATE POLICY "Admins can select leads"
  ON public.leads FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert leads"
  ON public.leads FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update leads"
  ON public.leads FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete leads"
  ON public.leads FOR DELETE
  TO authenticated
  USING (public.is_admin());
