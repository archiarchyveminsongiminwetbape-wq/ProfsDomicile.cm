import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { customAuth, type Session } from './customAuth';

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (params: {
    email: string;
    password: string;
    full_name: string;
    role: 'parent' | 'teacher';
    phone?: string;
    city?: string;
  }) => Promise<{ error: string | null }>;
  signOut: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const s = customAuth.getSession();
    if (s) {
      customAuth.refreshSession().then((refreshed) => {
        setSession(refreshed ?? s);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  const signIn: AuthContextValue['signIn'] = async (email, password) => {
    const { error, session } = await customAuth.signIn(email, password);
    if (!error && session) setSession(session);
    return { error };
  };

  const signUp: AuthContextValue['signUp'] = async (params) => {
    const { error, session } = await customAuth.signUp(params);
    if (!error && session) setSession(session);
    return { error };
  };

  const signOut = () => {
    customAuth.signOut();
    setSession(null);
  };

  const refreshProfile = async () => {
    const refreshed = await customAuth.refreshSession();
    if (refreshed) setSession(refreshed);
  };

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
