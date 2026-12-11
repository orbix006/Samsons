-- Samson Music Academy — Non-destructive CMS Gallery, Video & Media Library Schema
-- Safely provisions `public.media_library`, `public.gallery_items`, and the
-- `cms-media` Storage bucket (supporting images and MP4/WebM/MOV videos) while
-- preserving all existing `site_content`, `studio_items`, and `class-media` rows.

-- 1. Centralized Media Library
CREATE TABLE IF NOT EXISTS public.media_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  alt_text TEXT,
  file_url TEXT NOT NULL,
  storage_bucket TEXT NOT NULL DEFAULT 'class-media',
  storage_path TEXT,
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  section_tag TEXT NOT NULL DEFAULT 'general' CHECK (
    section_tag IN ('homepage', 'about', 'story', 'studio', 'gallery', 'general')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_media_library_section_created
  ON public.media_library (section_tag, created_at DESC);

ALTER TABLE public.media_library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage media library" ON public.media_library;
CREATE POLICY "Admins can manage media library"
  ON public.media_library FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. Public Website Gallery & Videos (Images, Uploaded Videos, YouTube, Instagram Reels)
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  media_type TEXT NOT NULL CHECK (
    media_type IN ('image', 'video_upload', 'youtube', 'instagram_reel')
  ),
  media_url TEXT NOT NULL,
  thumbnail_url TEXT,
  category TEXT,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_gallery_items_published_order
  ON public.gallery_items (is_published, display_order ASC, created_at DESC);

ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published gallery items" ON public.gallery_items;
CREATE POLICY "Public can view published gallery items"
  ON public.gallery_items FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage gallery items" ON public.gallery_items;
CREATE POLICY "Admins can manage gallery items"
  ON public.gallery_items FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. CMS Media Storage Bucket (supports images and MP4/WebM/MOV video uploads up to 50 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cms-media',
  'cms-media',
  TRUE,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view cms media" ON storage.objects;
CREATE POLICY "Public can view cms media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'cms-media');

DROP POLICY IF EXISTS "Admins can upload cms media" ON storage.objects;
CREATE POLICY "Admins can upload cms media"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'cms-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update cms media" ON storage.objects;
CREATE POLICY "Admins can update cms media"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'cms-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete cms media" ON storage.objects;
CREATE POLICY "Admins can delete cms media"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'cms-media' AND public.is_admin());
