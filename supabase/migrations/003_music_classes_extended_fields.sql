-- Samson Music Academy — Non-destructive Class Schema & Storage Migration
-- Safely extends `public.music_classes` without modifying or dropping existing rows,
-- and provisions the `class-media` Supabase Storage bucket for class thumbnails.

ALTER TABLE public.music_classes
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS instructor_name TEXT,
  ADD COLUMN IF NOT EXISTS duration TEXT,
  ADD COLUMN IF NOT EXISTS schedule TEXT,
  ADD COLUMN IF NOT EXISTS pricing TEXT,
  ADD COLUMN IF NOT EXISTS enrollment_status TEXT NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now());

-- Add check constraint safely if not already present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'music_classes_enrollment_status_check'
  ) THEN
    ALTER TABLE public.music_classes
      ADD CONSTRAINT music_classes_enrollment_status_check
      CHECK (enrollment_status IN ('open', 'waitlist', 'full', 'closed'));
  END IF;
END
$$;

-- Supabase Storage bucket for class thumbnails & gallery photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'class-media',
  'class-media',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view class media" ON storage.objects;
CREATE POLICY "Public can view class media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'class-media');

DROP POLICY IF EXISTS "Admins can upload class media" ON storage.objects;
CREATE POLICY "Admins can upload class media"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'class-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update class media" ON storage.objects;
CREATE POLICY "Admins can update class media"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'class-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete class media" ON storage.objects;
CREATE POLICY "Admins can delete class media"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'class-media' AND public.is_admin());
