-- Samson Music Academy — Enterprise Security Hardening Migration
-- Verifies RLS on all protected tables, locks self-escalation on `profiles.role`,
-- provisions a private `private-media` bucket (short-lived signed URLs only),
-- and hardens anonymous vs admin permissions across tables & storage.

-- 1. Ensure Row Level Security is strictly enabled on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitor_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;

-- 2. Prevent non-admin users from modifying their own `profiles.role`
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND COALESCE(current_setting('role', TRUE), '') <> 'service_role'
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator privileges required to change role.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Allow authenticated users to update only their own non-role profile fields (name, email, avatar_url)
DROP POLICY IF EXISTS "Users can update own profile details" ON public.profiles;
CREATE POLICY "Users can update own profile details"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- 3. Private Storage Bucket for Confidential Documents / Restricted Assets
-- Never publicly accessible; accessed exclusively via authenticated admin signed URLs.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'private-media',
  'private-media',
  FALSE,
  10485760,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'application/pdf'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admins can view private media" ON storage.objects;
CREATE POLICY "Admins can view private media"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'private-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can upload private media" ON storage.objects;
CREATE POLICY "Admins can upload private media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'private-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update private media" ON storage.objects;
CREATE POLICY "Admins can update private media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'private-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete private media" ON storage.objects;
CREATE POLICY "Admins can delete private media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'private-media' AND public.is_admin());
