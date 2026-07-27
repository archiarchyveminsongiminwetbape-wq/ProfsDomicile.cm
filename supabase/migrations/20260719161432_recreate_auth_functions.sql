/*
# Recreate auth functions with new signatures to force PostgREST cache reload
*/

-- Drop and recreate with slightly different approach
DROP FUNCTION IF EXISTS public.verify_password(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.create_auth_user(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Recreate verify_password
CREATE OR REPLACE FUNCTION public.verify_password(p_email TEXT, p_password TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = auth, public AS $$
DECLARE
  v_user auth.users%ROWTYPE;
BEGIN
  SELECT * INTO v_user FROM auth.users WHERE email = p_email LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF v_user.encrypted_password = crypt(p_password, v_user.encrypted_password) THEN
    RETURN v_user.id;
  END IF;
  RETURN NULL;
END;
$$;

-- Recreate create_auth_user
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
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    is_sso_user, is_anonymous
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    p_id, 'authenticated', 'authenticated', p_email,
    crypt(p_password, gen_salt('bf', 10)),
    now(), now(), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('full_name', p_full_name, 'role', p_role, 'phone', p_phone, 'city', p_city),
    false, false
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (
    gen_random_uuid(), p_id,
    jsonb_build_object('sub', p_id, 'email', p_email, 'email_verified', true),
    'email', p_id, now(), now(), now()
  )
  ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, email, full_name, role, phone, city)
  VALUES (p_id, p_email, p_full_name, p_role, NULLIF(p_phone, ''), NULLIF(p_city, ''))
  ON CONFLICT (id) DO NOTHING;

  IF p_role = 'teacher' THEN
    INSERT INTO public.teacher_profiles (user_id, city)
    VALUES (p_id, NULLIF(p_city, ''))
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN p_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_password(TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_auth_user(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
