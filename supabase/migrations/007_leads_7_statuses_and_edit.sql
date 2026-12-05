-- Samson Music Academy — Non-destructive 7-Status Leads & Security Migration
-- Preserves all existing lead records, supports all 7 lead lifecycle statuses,
-- and maintains strict admin-only Row Level Security policies.

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS message TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'contact_section',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now());

UPDATE public.leads SET status = 'converted' WHERE status = 'enrolled';
UPDATE public.leads SET status = 'closed' WHERE status = 'archived';

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_status_check
  CHECK (
    status IN (
      'new',
      'contacted',
      'interested',
      'trial_scheduled',
      'converted',
      'not_interested',
      'closed'
    )
  );

CREATE INDEX IF NOT EXISTS idx_leads_location
  ON public.leads (location);

CREATE INDEX IF NOT EXISTS idx_leads_preferred
  ON public.leads (preferred);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.leads FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
