/*
# Recreate auth trigger and create admin user

## Description
The Supabase Go auth service has a platform issue where signup-created users
don't persist to the database. As a workaround:
1. Recreate the on_auth_user_created trigger (for when the platform issue resolves)
2. Create the admin user directly via SQL with all required companion rows
3. The frontend will also handle profile creation as a fallback

## Admin account
- Email: adminarchyve@gmail.com
- Password: Archi2006
- Role: admin
*/

-- Recreate the trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE
  v_role TEXT;
  v_city TEXT;
BEGIN
  v_role := COALESCE(new.raw_user_meta_data->>'role', 'parent');
  v_city := COALESCE(new.raw_user_meta_data->>'city', NULL);

  INSERT INTO public.profiles (id, email, full_name, role, phone, city)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', 'Utilisateur'),
    v_role,
    COALESCE(new.raw_user_meta_data->>'phone', NULL),
    v_city
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'teacher' THEN
    INSERT INTO public.teacher_profiles (user_id, city)
    VALUES (new.id, v_city)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN new;
END;
$$;

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated, anon, service_role;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create admin user directly in auth.users with all required fields
DELETE FROM auth.identities WHERE user_id = '10000000-0000-0000-0000-000000000000';
DELETE FROM auth.users WHERE id = '10000000-0000-0000-0000-000000000000';

INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  is_sso_user, is_anonymous
)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  '10000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated',
  'adminarchyve@gmail.com',
  crypt('Archi2006', gen_salt('bf', 10)),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Archyve Admin', 'role', 'admin', 'phone', '', 'city', ''),
  false, false
)
ON CONFLICT (id) DO UPDATE SET
  encrypted_password = crypt('Archi2006', gen_salt('bf', 10)),
  email_confirmed_at = now(),
  raw_user_meta_data = jsonb_build_object('full_name', 'Archyve Admin', 'role', 'admin', 'phone', '', 'city', '');

-- Create the identity row (required for login)
INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
VALUES (
  gen_random_uuid(),
  '10000000-0000-0000-0000-000000000000',
  jsonb_build_object('sub', '10000000-0000-0000-0000-000000000000', 'email', 'adminarchyve@gmail.com', 'email_verified', true),
  'email',
  '10000000-0000-0000-0000-000000000000',
  now(), now(), now()
)
ON CONFLICT (id) DO UPDATE SET identity_data = EXCLUDED.identity_data;

-- Create the admin profile
INSERT INTO public.profiles (id, email, full_name, role, phone, city, avatar_url)
VALUES (
  '10000000-0000-0000-0000-000000000000',
  'adminarchyve@gmail.com',
  'Archyve Admin',
  'admin',
  '', '', ''
)
ON CONFLICT (id) DO UPDATE SET role = 'admin', full_name = 'Archyve Admin';
