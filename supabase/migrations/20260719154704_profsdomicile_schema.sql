/*
# ProfsDomicile.cm — Plateforme de cours de répétition à domicile

## Description
Schéma complet pour une plateforme mettant en relation des parents et des répétiteurs
(professeurs) à domicile au Cameroun. Les professeurs s'abonnent pour être visibles ;
l'admin approuve manuellement chaque professeur avant qu'il n'apparaisse dans les recherches.

## Nouvelles tables
1. `profiles` — tous les utilisateurs (admin, parent, teacher). Liée à auth.users via trigger.
2. `teacher_profiles` — extension du profil pour les enseignants (matières, niveaux, tarif,
   statut d'approbation, abonnement premium).
3. `teacher_availability` — créneaux de disponibilité hebdomadaires récurrents + créneaux
   ponctuels par date, utilisés pour le calendrier interactif et la réservation.
4. `bookings` — réservations de cours entre un parent et un professeur (statut, date, heure).
5. `conversations` — conversation 1-à-1 entre un parent et un professeur.
6. `messages` — messages d'une conversation (realtime).
7. `subscription_payments` — paiements d'abonnement des enseignants.
8. `reviews` — avis laissés par les parents sur les professeurs (note + commentaire).

## Sécurité (RLS)
- RLS activé sur toutes les tables.
- `profiles` : lecture publique, écriture par le propriétaire ou admin.
- `teacher_profiles` : lecture publique (mais le frontend ne montre que les `approved`),
  écriture par le propriétaire ou admin.
- `teacher_availability` : lecture publique, écriture par le professeur propriétaire ou admin.
- `bookings` : lecture/écriture par le parent ou le professeur concerné, ou admin.
- `conversations`/`messages` : accès limité aux deux participants ou admin.
- `subscription_payments` : lecture par le professeur ou admin.
- `reviews` : lecture publique, écriture par le parent auteur.

## Notes importantes
- Le trigger `handle_new_user` crée automatiquement un profil (et un teacher_profiles si
  role='teacher') à l'inscription via Supabase Auth.
- Un compte admin est créé manuellement avec un UUID fixe.
- Realtime est activé sur messages, conversations et bookings.
- Toutes les politiques sont idempotentes (DROP POLICY IF EXISTS avant CREATE POLICY).
*/

-- ==================== EXTENSIONS =======================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ======================== TABLES ================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL UNIQUE,
  full_name   TEXT,
  role        TEXT NOT NULL DEFAULT 'parent' CHECK (role IN ('admin', 'parent', 'teacher')),
  phone       TEXT,
  city        TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.teacher_profiles (
  user_id                  UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  subjects                 TEXT[] NOT NULL DEFAULT '{}',
  levels                   TEXT[] NOT NULL DEFAULT '{}',
  city                     TEXT,
  quartier                 TEXT,
  tarif_fcfa               INTEGER NOT NULL DEFAULT 0 CHECK (tarif_fcfa >= 0),
  diplomas                 TEXT,
  experience_years         INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  bio                      TEXT,
  photo_url                TEXT,
  status                   TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  subscription_active      BOOLEAN NOT NULL DEFAULT false,
  subscription_expires_at  TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.teacher_availability (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day_of_week     INTEGER CHECK (day_of_week BETWEEN 0 AND 6), -- 0=dimanche ... 6=samedi
  specific_date   DATE, -- si renseigné, créneau ponctuel (prioritaire sur day_of_week)
  start_time      TEXT NOT NULL, -- "HH:MM"
  end_time        TEXT NOT NULL, -- "HH:MM"
  is_recurring    BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (
    (is_recurring AND day_of_week IS NOT NULL AND specific_date IS NULL)
    OR (NOT is_recurring AND specific_date IS NOT NULL AND day_of_week IS NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_date    DATE NOT NULL,
  session_time    TEXT NOT NULL,
  duration_hours  INTEGER NOT NULL DEFAULT 1 CHECK (duration_hours > 0),
  student_name    TEXT,
  student_level   TEXT,
  message         TEXT,
  status          TEXT NOT NULL DEFAULT 'en_attente' CHECK (status IN ('en_attente', 'confirmee', 'annulee')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(teacher_id, session_date, session_time)
);

CREATE TABLE IF NOT EXISTS public.conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(parent_id, teacher_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content         TEXT NOT NULL CHECK (length(content) > 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscription_payments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount_fcfa INTEGER NOT NULL DEFAULT 5000 CHECK (amount_fcfa > 0),
  provider    TEXT NOT NULL DEFAULT 'campay' CHECK (provider IN ('campay', 'stripe', 'paypal', 'mobile_money')),
  status      TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('pending', 'success', 'failed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(teacher_id, parent_id)
);

-- ======================== INDICES ================================
CREATE INDEX IF NOT EXISTS idx_profiles_email           ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role            ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_city            ON public.profiles(city);
CREATE INDEX IF NOT EXISTS idx_teacher_status           ON public.teacher_profiles(status);
CREATE INDEX IF NOT EXISTS idx_teacher_subscription     ON public.teacher_profiles(subscription_active);
CREATE INDEX IF NOT EXISTS idx_teacher_city             ON public.teacher_profiles(city);
CREATE INDEX IF NOT EXISTS idx_availability_teacher     ON public.teacher_availability(teacher_id);
CREATE INDEX IF NOT EXISTS idx_availability_date        ON public.teacher_availability(specific_date);
CREATE INDEX IF NOT EXISTS idx_bookings_teacher         ON public.bookings(teacher_id);
CREATE INDEX IF NOT EXISTS idx_bookings_parent          ON public.bookings(parent_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date            ON public.bookings(session_date);
CREATE INDEX IF NOT EXISTS idx_conv_parent              ON public.conversations(parent_id);
CREATE INDEX IF NOT EXISTS idx_conv_teacher             ON public.conversations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_msg_conversation         ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_msg_created              ON public.messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_teacher         ON public.subscription_payments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_reviews_teacher          ON public.reviews(teacher_id);

-- ===================== ROW LEVEL SECURITY =======================
ALTER TABLE public.profiles                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_availability    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews                 ENABLE ROW LEVEL SECURITY;

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- Fonction helper : vérifier si admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- profiles
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS profiles_insert ON public.profiles;
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS profiles_delete ON public.profiles;
CREATE POLICY profiles_delete ON public.profiles FOR DELETE TO authenticated USING (public.is_admin());

-- teacher_profiles
DROP POLICY IF EXISTS teacher_profiles_select ON public.teacher_profiles;
CREATE POLICY teacher_profiles_select ON public.teacher_profiles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS teacher_profiles_insert ON public.teacher_profiles;
CREATE POLICY teacher_profiles_insert ON public.teacher_profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS teacher_profiles_update ON public.teacher_profiles;
CREATE POLICY teacher_profiles_update ON public.teacher_profiles FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS teacher_profiles_delete ON public.teacher_profiles;
CREATE POLICY teacher_profiles_delete ON public.teacher_profiles FOR DELETE TO authenticated USING (public.is_admin());

-- teacher_availability
DROP POLICY IF EXISTS availability_select ON public.teacher_availability;
CREATE POLICY availability_select ON public.teacher_availability FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS availability_insert ON public.teacher_availability;
CREATE POLICY availability_insert ON public.teacher_availability FOR INSERT TO authenticated WITH CHECK (teacher_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS availability_update ON public.teacher_availability;
CREATE POLICY availability_update ON public.teacher_availability FOR UPDATE TO authenticated USING (teacher_id = auth.uid() OR public.is_admin()) WITH CHECK (teacher_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS availability_delete ON public.teacher_availability;
CREATE POLICY availability_delete ON public.teacher_availability FOR DELETE TO authenticated USING (teacher_id = auth.uid() OR public.is_admin());

-- bookings
DROP POLICY IF EXISTS bookings_select ON public.bookings;
CREATE POLICY bookings_select ON public.bookings FOR SELECT TO authenticated USING (teacher_id = auth.uid() OR parent_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS bookings_insert ON public.bookings;
CREATE POLICY bookings_insert ON public.bookings FOR INSERT TO authenticated WITH CHECK (parent_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS bookings_update ON public.bookings;
CREATE POLICY bookings_update ON public.bookings FOR UPDATE TO authenticated USING (teacher_id = auth.uid() OR parent_id = auth.uid() OR public.is_admin()) WITH CHECK (teacher_id = auth.uid() OR parent_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS bookings_delete ON public.bookings;
CREATE POLICY bookings_delete ON public.bookings FOR DELETE TO authenticated USING (teacher_id = auth.uid() OR parent_id = auth.uid() OR public.is_admin());

-- conversations
DROP POLICY IF EXISTS conversations_select ON public.conversations;
CREATE POLICY conversations_select ON public.conversations FOR SELECT TO authenticated USING (parent_id = auth.uid() OR teacher_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS conversations_insert ON public.conversations;
CREATE POLICY conversations_insert ON public.conversations FOR INSERT TO authenticated WITH CHECK (parent_id = auth.uid() OR teacher_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS conversations_update ON public.conversations;
CREATE POLICY conversations_update ON public.conversations FOR UPDATE TO authenticated USING (parent_id = auth.uid() OR teacher_id = auth.uid() OR public.is_admin());

-- messages
DROP POLICY IF EXISTS messages_select ON public.messages;
CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
    AND (c.parent_id = auth.uid() OR c.teacher_id = auth.uid())
  ) OR public.is_admin()
);
DROP POLICY IF EXISTS messages_insert ON public.messages;
CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated WITH CHECK (
  sender_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
    AND (c.parent_id = auth.uid() OR c.teacher_id = auth.uid())
  )
);

-- subscription_payments
DROP POLICY IF EXISTS payments_select ON public.subscription_payments;
CREATE POLICY payments_select ON public.subscription_payments FOR SELECT TO authenticated USING (teacher_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS payments_insert ON public.subscription_payments;
CREATE POLICY payments_insert ON public.subscription_payments FOR INSERT TO authenticated WITH CHECK (teacher_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS payments_update ON public.subscription_payments;
CREATE POLICY payments_update ON public.subscription_payments FOR UPDATE TO authenticated USING (public.is_admin());

-- reviews
DROP POLICY IF EXISTS reviews_select ON public.reviews;
CREATE POLICY reviews_select ON public.reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS reviews_insert ON public.reviews;
CREATE POLICY reviews_insert ON public.reviews FOR INSERT TO authenticated WITH CHECK (parent_id = auth.uid());
DROP POLICY IF EXISTS reviews_update ON public.reviews;
CREATE POLICY reviews_update ON public.reviews FOR UPDATE TO authenticated USING (parent_id = auth.uid());
DROP POLICY IF EXISTS reviews_delete ON public.reviews;
CREATE POLICY reviews_delete ON public.reviews FOR DELETE TO authenticated USING (parent_id = auth.uid());

-- ================== TRIGGERS & FONCTIONS ====================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER AS $$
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.update_profiles_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN new.updated_at = now(); RETURN new; END; $$;
DROP TRIGGER IF EXISTS update_profiles_timestamp_trigger ON public.profiles;
CREATE TRIGGER update_profiles_timestamp_trigger
BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_profiles_timestamp();

CREATE OR REPLACE FUNCTION public.update_teacher_profiles_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN new.updated_at = now(); RETURN new; END; $$;
DROP TRIGGER IF EXISTS update_teacher_profiles_timestamp_trigger ON public.teacher_profiles;
CREATE TRIGGER update_teacher_profiles_timestamp_trigger
BEFORE UPDATE ON public.teacher_profiles FOR EACH ROW EXECUTE FUNCTION public.update_teacher_profiles_timestamp();

CREATE OR REPLACE FUNCTION public.update_conversations_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN new.updated_at = now(); RETURN new; END; $$;
DROP TRIGGER IF EXISTS update_conversations_timestamp_trigger ON public.conversations;
CREATE TRIGGER update_conversations_timestamp_trigger
BEFORE UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.update_conversations_timestamp();

-- ===================== REALTIME =============================
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.messages; EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations; EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings; EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;

-- ===================== COMPTE ADMIN =============================
-- Email : adminarchyve@gmail.com / Mot de passe : Archi2006
DELETE FROM auth.users WHERE id = '10000000-0000-0000-0000-000000000000';

INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  '10000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated',
  'adminarchyve@gmail.com',
  crypt('Archi2006', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Archyve Admin', 'role', 'admin', 'phone', '', 'city', '')
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, city, avatar_url)
VALUES (
  '10000000-0000-0000-0000-000000000000',
  'adminarchyve@gmail.com',
  'Archyve Admin',
  'admin',
  '', '', ''
)
ON CONFLICT (id) DO UPDATE SET role = 'admin', full_name = 'Archyve Admin';
