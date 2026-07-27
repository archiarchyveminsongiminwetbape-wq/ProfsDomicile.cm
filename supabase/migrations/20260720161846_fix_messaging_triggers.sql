-- Update conversation's updated_at when a new message is inserted
-- This makes conversations bubble to the top when new messages arrive
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET updated_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_conversation_on_message ON messages;
CREATE TRIGGER trigger_update_conversation_on_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_on_message();

-- Add unread_messages column to track unread count per conversation side
-- We use two columns: parent_unread and teacher_unread
ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS parent_unread integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS teacher_unread integer DEFAULT 0;

-- Function to increment unread count when a message is inserted
CREATE OR REPLACE FUNCTION increment_unread_count()
RETURNS TRIGGER AS $$
DECLARE
  conv_parent_id uuid;
  conv_teacher_id uuid;
BEGIN
  SELECT parent_id, teacher_id INTO conv_parent_id, conv_teacher_id
  FROM conversations WHERE id = NEW.conversation_id;

  IF NEW.sender_id = conv_parent_id THEN
    -- Parent sent message, increment teacher's unread
    UPDATE conversations SET teacher_unread = teacher_unread + 1 WHERE id = NEW.conversation_id;
  ELSIF NEW.sender_id = conv_teacher_id THEN
    -- Teacher sent message, increment parent's unread
    UPDATE conversations SET parent_unread = parent_unread + 1 WHERE id = NEW.conversation_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_increment_unread ON messages;
CREATE TRIGGER trigger_increment_unread
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION increment_unread_count();

-- Function to reset unread count for a user
CREATE OR REPLACE FUNCTION reset_unread(p_conv_id uuid, p_user_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE conversations
  SET parent_unread = CASE WHEN parent_id = p_user_id THEN 0 ELSE parent_unread END,
      teacher_unread = CASE WHEN teacher_id = p_user_id THEN 0 ELSE teacher_unread END
  WHERE id = p_conv_id;
END;
$$ LANGUAGE plpgsql;
