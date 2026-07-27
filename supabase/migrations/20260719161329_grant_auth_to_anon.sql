/*
# Make auth RPC functions callable by anon key

## Description
Since the Supabase Go auth service AND edge functions are not working on this
project, we need the frontend (using the anon key) to be able to authenticate
directly. This migration:
1. Grants EXECUTE on verify_password and create_auth_user to the anon role.
2. Allows anon to insert/delete sessions.
3. The frontend will call these RPCs directly with the anon key.
*/

-- Allow anon to call the auth functions
GRANT EXECUTE ON FUNCTION public.verify_password(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_auth_user(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- Allow anon to manage sessions (the frontend creates/deletes sessions)
DROP POLICY IF EXISTS sessions_select ON public.sessions;
CREATE POLICY sessions_select ON public.sessions FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS sessions_insert ON public.sessions;
CREATE POLICY sessions_insert ON public.sessions FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS sessions_delete ON public.sessions;
CREATE POLICY sessions_delete ON public.sessions FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS sessions_update ON public.sessions;
CREATE POLICY sessions_update ON public.sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
