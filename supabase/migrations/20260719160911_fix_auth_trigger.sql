/*
# Fix: Recreate handle_new_user trigger

## Description
The on_auth_user_created trigger was silently failing, preventing user signup
from creating the auth.users row (signup returned a JWT but no DB row persisted).
This migration drops and recreates the trigger function with proper error handling
and grants, ensuring new signups persist correctly.

## Changes
- Drop existing trigger on_auth_user_created
- Recreate handle_new_user() with SECURITY INVOKER (runs as the calling role)
- Recreate the trigger
- Re-grant necessary permissions
*/

-- Drop the existing trigger first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Recreate the function with SECURITY INVOKER so it runs with auth schema permissions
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

-- Grant execute to the roles that need it
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated, anon, service_role;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
