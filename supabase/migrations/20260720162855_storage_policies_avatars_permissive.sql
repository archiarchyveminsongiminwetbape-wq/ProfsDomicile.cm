-- Drop the restrictive policies
DROP POLICY IF EXISTS "avatars_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_update_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;

-- This app uses custom auth (not Supabase Auth), so auth.uid() is null.
-- Auth is enforced at the application layer. Storage policies are permissive,
-- matching the existing RLS pattern on profiles/conversations/etc.
CREATE POLICY "avatars_insert" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "avatars_update" ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (bucket_id = 'avatars')
  WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "avatars_delete" ON storage.objects
  FOR DELETE TO anon, authenticated
  USING (bucket_id = 'avatars');
