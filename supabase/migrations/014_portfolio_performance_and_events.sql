-- Samson Music Academy — Portfolio Management Revamp (Performances & Events)
-- Additive migration extending existing `public.gallery_items` (Performances)
-- and `public.studio_items` (Events) without duplicating tables or breaking
-- existing RLS policies.

-- 1. Extend gallery_items for Performance subheadings
ALTER TABLE public.gallery_items
  ADD COLUMN IF NOT EXISTS subheading TEXT;

-- 2. Extend studio_items for Event bullet points, multi-image galleries, videos, and timestamps
ALTER TABLE public.studio_items
  ADD COLUMN IF NOT EXISTS bullet_points TEXT[] DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS videos TEXT[] DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now());

-- Backfill `images` from legacy `thumbnail_url` when `images` is empty so existing
-- rows work seamlessly with multi-image Event carousels.
UPDATE public.studio_items
SET images = ARRAY[thumbnail_url]
WHERE thumbnail_url IS NOT NULL
  AND length(trim(thumbnail_url)) > 0
  AND (images IS NULL OR array_length(images, 1) IS NULL);

-- 3. Ensure RLS remains enforced with strict public-read / admin-write separation
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_items ENABLE ROW LEVEL SECURITY;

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

DROP POLICY IF EXISTS "Public can view active studio items" ON public.studio_items;
CREATE POLICY "Public can view active studio items"
  ON public.studio_items FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage studio items" ON public.studio_items;
CREATE POLICY "Admins can manage studio items"
  ON public.studio_items FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Allow Portfolio folder tags in media_library if tagged directly
ALTER TABLE public.media_library
  DROP CONSTRAINT IF EXISTS media_library_section_tag_check;

ALTER TABLE public.media_library
  ADD CONSTRAINT media_library_section_tag_check CHECK (
    section_tag IN (
      'homepage',
      'about',
      'story',
      'studio',
      'gallery',
      'performances',
      'events',
      'general'
    )
  );
