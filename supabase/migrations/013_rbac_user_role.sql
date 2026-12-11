-- Samson Music Academy — Non-destructive RBAC Role Alignment Migration
-- Extends `public.profiles.role` to allow `'user'` alongside `'admin'`,
-- `'instructor'`, and `'student'` so RBAC treats only `role = 'admin'` as
-- authorized for `/admin` while blocking `role = 'user'`.

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'user', 'instructor', 'student'));
