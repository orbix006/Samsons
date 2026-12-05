-- Samson Music Academy — Non-destructive Class Details & Instrument Migration
-- Preserves all existing `public.music_classes` rows while adding fields for
-- short descriptions, dedicated instrument details, and creation/update timestamps.

ALTER TABLE public.music_classes
  ADD COLUMN IF NOT EXISTS short_description TEXT,
  ADD COLUMN IF NOT EXISTS instrument_name TEXT,
  ADD COLUMN IF NOT EXISTS instrument_description TEXT,
  ADD COLUMN IF NOT EXISTS instrument_image TEXT,
  ADD COLUMN IF NOT EXISTS instrument_info TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now());

CREATE INDEX IF NOT EXISTS idx_music_classes_is_active_order
  ON public.music_classes (is_active, display_order ASC);

CREATE INDEX IF NOT EXISTS idx_music_classes_created_at
  ON public.music_classes (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_music_classes_instrument_name
  ON public.music_classes (instrument_name);

-- Ensure Row Level Security restricts writes strictly to admins while letting
-- visitors read only published (`is_active = TRUE`) classes.
ALTER TABLE public.music_classes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active music classes" ON public.music_classes;
CREATE POLICY "Public can view active music classes"
  ON public.music_classes FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage music classes" ON public.music_classes;
CREATE POLICY "Admins can manage music classes"
  ON public.music_classes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
