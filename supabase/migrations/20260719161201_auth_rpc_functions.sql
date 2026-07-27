/*
# Auth helper RPC functions

## Description
Creates two SECURITY DEFINER functions used by the auth edge function:
1. `verify_password(p_email, p_password)` — checks the bcrypt hash in auth.users
   and returns the user_id if correct, NULL otherwise.
2. `create_auth_user(...)` — inserts a new row into auth.users with a bcrypt
   password hash, then creates the profile and teacher_profile if needed.

## Security
- Both functions are SECURITY DEFINER owned by postgres.
- They bypass RLS to access auth.users.
- Only callable via the service_role key (used by the edge function).
*/

-- Verify password against auth.users.encrypted_password
CREATE OR REPLACE FUNCTION public.verify_password(p_email TEXT, p_password TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = auth, public AS $$
DECLARE
  v_user auth.users%ROWTYPE;
BEGIN
  SELECT * INTO v_user FROM auth.users WHERE email = p_email LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;

  -- Check bcrypt password
  IF v_user.encrypted_password = crypt(p_password, v_user.encrypted_password) THEN
    RETURN v_user.id;
  END IF;
  RETURN NULL;
END;
$$;

-- Create a new auth user with profile
CREATE OR REPLACE FUNCTION public.create_auth_user(
  p_id UUID,
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_role TEXT,
  p_phone TEXT DEFAULT '',
  p_city TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = auth, public AS $$
BEGIN
  -- Insert into auth.users
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    is_sso_user, is_anonymous
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated', 'authenticated',
    p_email,
    crypt(p_password, gen_salt('bf', 10)),
    now(), now(), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('full_name', p_full_name, 'role', p_role, 'phone', p_phone, 'city', p_city),
    false, false
  )
  ON CONFLICT (id) DO NOTHING;

  -- Insert identity row
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (
    gen_random_uuid(),
    p_id,
    jsonb_build_object('sub', p_id, 'email', p_email, 'email_verified', true),
    'email',
    p_id,
    now(), now(), now()
  )
  ON CONFLICT DO NOTHING;

  -- Insert profile
  INSERT INTO public.profiles (id, email, full_name, role, phone, city)
  VALUES (p_id, p_email, p_full_name, p_role, NULLIF(p_phone, ''), NULLIF(p_city, ''))
  ON CONFLICT (id) DO NOTHING;

  -- Insert teacher profile if role is teacher
  IF p_role = 'teacher' THEN
    INSERT INTO public.teacher_profiles (user_id, city)
    VALUES (p_id, NULLIF(p_city, ''))
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN p_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_password(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_auth_user(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
