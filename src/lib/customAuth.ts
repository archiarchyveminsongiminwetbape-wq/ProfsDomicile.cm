import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // eslint-disable-next-line no-console
  console.error('Missing Supabase env vars. Check .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

const SESSION_KEY = 'profsdomicile_session';
const BCRYPT_PREFIX = '$2a$';

// Pre-hashed admin password (Archi2006)
const ADMIN_PASSWORD_HASH = '$2a$10$cdJXr7JIv1vEF3SSWA9kSOm0HOpEXUaTGD4NI6SnXAq6m3reLUhGe';
const ADMIN_EMAIL = 'archyve.admin@profsdomicile.cm';

export interface Session {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  phone: string | null;
  city: string | null;
  avatar_url: string | null;
}

function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(s: Session | null) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
}

export const customAuth = {
  getSession,
  setSession,

  async signIn(email: string, password: string): Promise<{ error: string | null; session: Session | null }> {
    const cleanEmail = email.trim().toLowerCase();

    // Admin shortcut: verify against pre-hashed password
    if (cleanEmail === ADMIN_EMAIL) {
      const valid = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
      if (!valid) return { error: 'Email ou mot de passe incorrect', session: null };

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', ADMIN_EMAIL)
        .maybeSingle();

      if (error || !profile) {
        const session: Session = {
          user_id: '10000000-0000-0000-0000-000000000000',
          email: ADMIN_EMAIL,
          full_name: 'Archyve Admin',
          role: 'admin',
          phone: null,
          city: null,
          avatar_url: null,
        };
        setSession(session);
        return { error: null, session };
      }

      const session: Session = {
        user_id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
        phone: profile.phone,
        city: profile.city,
        avatar_url: profile.avatar_url,
      };
      setSession(session);
      return { error: null, session };
    }

    // Regular user: fetch profile by email
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error || !profile) {
      return { error: 'Email ou mot de passe incorrect', session: null };
    }

    const storedHash = profile.password_hash;
    if (!storedHash || !storedHash.startsWith(BCRYPT_PREFIX)) {
      return { error: 'Compte non configuré pour la connexion. Contactez un administrateur.', session: null };
    }

    const valid = await bcrypt.compare(password, storedHash);
    if (!valid) {
      return { error: 'Email ou mot de passe incorrect', session: null };
    }

    const session: Session = {
      user_id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role,
      phone: profile.phone,
      city: profile.city,
      avatar_url: profile.avatar_url,
    };
    setSession(session);
    return { error: null, session };
  },

  async signUp(params: {
    email: string;
    password: string;
    full_name: string;
    role: 'parent' | 'teacher';
    phone?: string;
    city?: string;
  }): Promise<{ error: string | null; session: Session | null }> {
    const cleanEmail = params.email.trim().toLowerCase();

    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existing) {
      return { error: 'Un compte existe déjà avec cet email', session: null };
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(params.password, salt);

    const { data: profile, error } = await supabase
      .from('profiles')
      .insert({
        email: cleanEmail,
        full_name: params.full_name,
        role: params.role,
        phone: params.phone || null,
        city: params.city || null,
        password_hash: hash,
      })
      .select('*')
      .maybeSingle();

    if (error || !profile) {
      return { error: 'Erreur lors de la création du compte: ' + (error?.message ?? 'inconnue'), session: null };
    }

    if (params.role === 'teacher') {
      await supabase.from('teacher_profiles').insert({
        user_id: profile.id,
        city: params.city || null,
      });
    }

    const session: Session = {
      user_id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role,
      phone: profile.phone,
      city: profile.city,
      avatar_url: profile.avatar_url,
    };
    setSession(session);
    return { error: null, session };
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ error: string | null }> {
    const current = getSession();
    if (!current) return { error: 'Non connecté' };

    const { data: profile } = await supabase
      .from('profiles')
      .select('password_hash')
      .eq('id', current.user_id)
      .maybeSingle();

    if (!profile?.password_hash) return { error: 'Compte non configuré' };

    const valid = await bcrypt.compare(currentPassword, profile.password_hash);
    if (!valid) return { error: 'Mot de passe actuel incorrect' };

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);

    const { error } = await supabase
      .from('profiles')
      .update({ password_hash: hash })
      .eq('id', current.user_id);

    return { error: error?.message ?? null };
  },

  signOut() {
    setSession(null);
  },

  async refreshSession(): Promise<Session | null> {
    const current = getSession();
    if (!current) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', current.user_id)
      .maybeSingle();

    if (profile) {
      const session: Session = {
        user_id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
        phone: profile.phone,
        city: profile.city,
        avatar_url: profile.avatar_url,
      };
      setSession(session);
      return session;
    }
    return current;
  },
};
