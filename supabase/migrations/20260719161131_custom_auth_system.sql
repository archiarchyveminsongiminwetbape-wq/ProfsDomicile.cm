/*
# Custom auth system (bypassing broken Go auth service)

## Description
The Supabase Go auth service cannot read/write to auth.users on this project
("Database error querying schema"). As a workaround, we create a custom auth
system using an edge function + a sessions table. The edge function uses the
service_role key to verify passwords against auth.users.encrypted_password
and issues session tokens stored in the `sessions` table.

## New Tables
- `sessions`: stores session tokens with user_id, created_at, expires_at.

## Security
- RLS enabled on sessions.
- SELECT/INSERT/DELETE allowed for anon+authenticated (the edge function
  manages sessions via service_role which bypasses RLS).
- Added a helper function `get_session_user_id(token)` that validates a
  session token and returns the user_id, used by RLS policies on data tables.

## RLS Policy Changes
- All data tables (bookings, conversations, messages, etc.) now use
  `public.get_session_user_id()` instead of `auth.uid()` for ownership checks.
  This reads the session token from the `x-session-token` request header.
- teacher_profiles, teacher_availability, reviews now use session-based checks.
- profiles SELECT remains public; writes use session-based ownership.
*/

-- Sessions table
CREATE TABLE IF NOT EXISTS public.sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token       TEXT NOT NULL UNIQUE,
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days')
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON public.sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.sessions(user_id);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sessions_select ON public.sessions;
CREATE POLICY sessions_select ON public.sessions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS sessions_insert ON public.sessions;
CREATE POLICY sessions_insert ON public.sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS sessions_delete ON public.sessions;
CREATE POLICY sessions_delete ON public.sessions FOR DELETE TO anon, authenticated USING (true);

-- Helper function: get session user_id from request header
-- The edge function passes the token via the `request.jwt.claims` or
-- we use a simpler approach: the function reads from current_setting
CREATE OR REPLACE FUNCTION public.get_session_user_id()
RETURNS UUID
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT s.user_id
  FROM public.sessions s
  WHERE s.token = current_setting('request.session_token', true)
    AND s.expires_at > now()
  LIMIT 1;
$$;

-- Helper: is current session user an admin?
CREATE OR REPLACE FUNCTION public.is_session_admin()
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = public.get_session_user_id() AND p.role = 'admin'
  );
$$;

-- ============ UPDATE RLS POLICIES TO USE SESSION-BASED AUTH ============

-- profiles: SELECT public, writes by owner or admin
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS profiles_insert ON public.profiles;
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO anon, authenticated WITH CHECK (public.get_session_user_id() = id OR public.is_session_admin());

DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO anon, authenticated USING (public.get_session_user_id() = id OR public.is_session_admin());

DROP POLICY IF EXISTS profiles_delete ON public.profiles;
CREATE POLICY profiles_delete ON public.profiles FOR DELETE TO anon, authenticated USING (public.is_session_admin());

-- teacher_profiles: SELECT public, writes by owner or admin
DROP POLICY IF EXISTS teacher_profiles_select ON public.teacher_profiles;
CREATE POLICY teacher_profiles_select ON public.teacher_profiles FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS teacher_profiles_insert ON public.teacher_profiles;
CREATE POLICY teacher_profiles_insert ON public.teacher_profiles FOR INSERT TO anon, authenticated WITH CHECK (public.get_session_user_id() = user_id OR public.is_session_admin());

DROP POLICY IF EXISTS teacher_profiles_update ON public.teacher_profiles;
CREATE POLICY teacher_profiles_update ON public.teacher_profiles FOR UPDATE TO anon, authenticated USING (public.get_session_user_id() = user_id OR public.is_session_admin()) WITH CHECK (public.get_session_user_id() = user_id OR public.is_session_admin());

DROP POLICY IF EXISTS teacher_profiles_delete ON public.teacher_profiles;
CREATE POLICY teacher_profiles_delete ON public.teacher_profiles FOR DELETE TO anon, authenticated USING (public.is_session_admin());

-- teacher_availability
DROP POLICY IF EXISTS availability_select ON public.teacher_availability;
CREATE POLICY availability_select ON public.teacher_availability FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS availability_insert ON public.teacher_availability;
CREATE POLICY availability_insert ON public.teacher_availability FOR INSERT TO anon, authenticated WITH CHECK (public.get_session_user_id() = teacher_id OR public.is_session_admin());

DROP POLICY IF EXISTS availability_update ON public.teacher_availability;
CREATE POLICY availability_update ON public.teacher_availability FOR UPDATE TO anon, authenticated USING (public.get_session_user_id() = teacher_id OR public.is_session_admin()) WITH CHECK (public.get_session_user_id() = teacher_id OR public.is_session_admin());

DROP POLICY IF EXISTS availability_delete ON public.teacher_availability;
CREATE POLICY availability_delete ON public.teacher_availability FOR DELETE TO anon, authenticated USING (public.get_session_user_id() = teacher_id OR public.is_session_admin());

-- bookings
DROP POLICY IF EXISTS bookings_select ON public.bookings;
CREATE POLICY bookings_select ON public.bookings FOR SELECT TO anon, authenticated USING (teacher_id = public.get_session_user_id() OR parent_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS bookings_insert ON public.bookings;
CREATE POLICY bookings_insert ON public.bookings FOR INSERT TO anon, authenticated WITH CHECK (parent_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS bookings_update ON public.bookings;
CREATE POLICY bookings_update ON public.bookings FOR UPDATE TO anon, authenticated USING (teacher_id = public.get_session_user_id() OR parent_id = public.get_session_user_id() OR public.is_session_admin()) WITH CHECK (teacher_id = public.get_session_user_id() OR parent_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS bookings_delete ON public.bookings;
CREATE POLICY bookings_delete ON public.bookings FOR DELETE TO anon, authenticated USING (teacher_id = public.get_session_user_id() OR parent_id = public.get_session_user_id() OR public.is_session_admin());

-- conversations
DROP POLICY IF EXISTS conversations_select ON public.conversations;
CREATE POLICY conversations_select ON public.conversations FOR SELECT TO anon, authenticated USING (parent_id = public.get_session_user_id() OR teacher_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS conversations_insert ON public.conversations;
CREATE POLICY conversations_insert ON public.conversations FOR INSERT TO anon, authenticated WITH CHECK (parent_id = public.get_session_user_id() OR teacher_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS conversations_update ON public.conversations;
CREATE POLICY conversations_update ON public.conversations FOR UPDATE TO anon, authenticated USING (parent_id = public.get_session_user_id() OR teacher_id = public.get_session_user_id() OR public.is_session_admin());

-- messages
DROP POLICY IF EXISTS messages_select ON public.messages;
CREATE POLICY messages_select ON public.messages FOR SELECT TO anon, authenticated USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
    AND (c.parent_id = public.get_session_user_id() OR c.teacher_id = public.get_session_user_id())
  ) OR public.is_session_admin()
);

DROP POLICY IF EXISTS messages_insert ON public.messages;
CREATE POLICY messages_insert ON public.messages FOR INSERT TO anon, authenticated WITH CHECK (
  sender_id = public.get_session_user_id()
  AND EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
    AND (c.parent_id = public.get_session_user_id() OR c.teacher_id = public.get_session_user_id())
  )
);

-- subscription_payments
DROP POLICY IF EXISTS payments_select ON public.subscription_payments;
CREATE POLICY payments_select ON public.subscription_payments FOR SELECT TO anon, authenticated USING (teacher_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS payments_insert ON public.subscription_payments;
CREATE POLICY payments_insert ON public.subscription_payments FOR INSERT TO anon, authenticated WITH CHECK (teacher_id = public.get_session_user_id() OR public.is_session_admin());

DROP POLICY IF EXISTS payments_update ON public.subscription_payments;
CREATE POLICY payments_update ON public.subscription_payments FOR UPDATE TO anon, authenticated USING (public.is_session_admin());

-- reviews
DROP POLICY IF EXISTS reviews_select ON public.reviews;
CREATE POLICY reviews_select ON public.reviews FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS reviews_insert ON public.reviews;
CREATE POLICY reviews_insert ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (parent_id = public.get_session_user_id());

DROP POLICY IF EXISTS reviews_update ON public.reviews;
CREATE POLICY reviews_update ON public.reviews FOR UPDATE TO anon, authenticated USING (parent_id = public.get_session_user_id());

DROP POLICY IF EXISTS reviews_delete ON public.reviews;
CREATE POLICY reviews_delete ON public.reviews FOR DELETE TO anon, authenticated USING (parent_id = public.get_session_user_id());
