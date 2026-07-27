-- Migrate existing password hashes from phone column to password_hash
-- Only migrate rows where phone contains a bcrypt hash and password_hash is empty
UPDATE profiles
SET password_hash = phone,
    phone = NULL
WHERE phone LIKE '$2a$%'
  AND (password_hash IS NULL OR password_hash = '');

-- Add trigger to auto-deactivate expired subscriptions
CREATE OR REPLACE FUNCTION deactivate_expired_subscriptions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE teacher_profiles
  SET subscription_active = false
  WHERE subscription_active = true
    AND subscription_expires_at IS NOT NULL
    AND subscription_expires_at < now();
END;
$$;

-- Add trigger on teacher_profiles to check subscription on update/read
CREATE OR REPLACE FUNCTION check_subscription_on_read()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.subscription_active = true
     AND NEW.subscription_expires_at IS NOT NULL
     AND NEW.subscription_expires_at < now() THEN
    NEW.subscription_active = false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS teacher_profiles_subscription_check ON teacher_profiles;
CREATE TRIGGER teacher_profiles_subscription_check
  BEFORE UPDATE ON teacher_profiles
  FOR EACH ROW
  EXECUTE FUNCTION check_subscription_on_read();

-- Add favorites table for parents to save teachers
CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(parent_id, teacher_id)
);

ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "favorites_select" ON favorites FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "favorites_insert" ON favorites FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "favorites_update" ON favorites FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "favorites_delete" ON favorites FOR DELETE TO anon, authenticated USING (true);

-- Add notifications table for in-app notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'info',
  title text NOT NULL,
  body text,
  link text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select" ON notifications FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "notifications_insert" ON notifications FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "notifications_update" ON notifications FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "notifications_delete" ON notifications FOR DELETE TO anon, authenticated USING (true);

-- Enable realtime on new tables
ALTER TABLE favorites REPLICA IDENTITY FULL;
ALTER TABLE notifications REPLICA IDENTITY FULL;

-- Run the deactivation once now
SELECT deactivate_expired_subscriptions();
