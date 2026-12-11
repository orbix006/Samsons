-- Samson Music Academy — Non-destructive Alternative Phone & Operating Hours Migration
-- Extends `public.site_settings` with `alt_phone` and `operating_hours`
-- without modifying existing settings or contact rows.

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS alt_phone TEXT,
  ADD COLUMN IF NOT EXISTS operating_hours TEXT;
