import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { GraduationCap, Mail, Lock, User as UserIcon, Phone, MapPin, BookOpen, Home, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { CITIES } from '../lib/constants';
import type { Role } from '../lib/types';

export function AuthPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { signIn, signUp, session } = useAuth();

  const initialMode = params.get('mode') === 'signup' ? 'signup' : 'signin';
  const initialRole = (params.get('role') === 'teacher' ? 'teacher' : 'parent') as 'parent' | 'teacher';

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [role, setRole] = useState<'parent' | 'teacher'>(initialRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    if (session) {
      if (session.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    }
  }, [session, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await signIn(email.trim(), password);
        if (error) setError(error);
      } else {
        if (password.length < 6) {
          setError('Le mot de passe doit contenir au moins 6 caractères.');
          setLoading(false);
          return;
        }
        const { error } = await signUp({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          role,
          phone: phone.trim() || undefined,
          city: city || undefined,
        });
        if (error) setError(error);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-800 p-12 flex-col justify-between">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 30% 20%, white 1px, transparent 1px), radial-gradient(circle at 70% 80%, white 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />
        <Link to="/" className="relative flex items-center gap-2.5 text-white">
          <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div className="font-display font-extrabold text-xl">
            Profs<span className="text-gold-400">Domicile</span>
            <span className="text-brand-200 font-medium text-sm">.cm</span>
          </div>
        </Link>
        <div className="relative text-white">
          <h2 className="text-4xl font-extrabold font-display leading-tight">
            Le bon prof,<br />
            <span className="text-gold-400">à domicile.</span>
          </h2>
          <p className="mt-4 text-brand-50/90 max-w-md leading-relaxed">
            Rejoignez des milliers de familles et de répétiteurs camerounais.
            Réservez, échangez, progressez — en toute confiance.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 max-w-md">
            {[
              { v: '500+', l: 'Profs vérifiés' },
              { v: '18', l: 'Matières' },
              { v: '15', l: 'Villes' },
            ].map((s, i) => (
              <div key={i}>
                <p className="text-2xl font-extrabold font-display">{s.v}</p>
                <p className="text-xs text-brand-100/80">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative" />
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-800 mb-6">
            <ArrowLeft className="h-4 w-4" /> Retour à l'accueil
          </Link>

          <h1 className="text-3xl font-extrabold text-ink-900 font-display">
            {mode === 'signin' ? 'Connexion' : 'Créer un compte'}
          </h1>
          <p className="mt-2 text-ink-600">
            {mode === 'signin'
              ? 'Accédez à votre espace personnel.'
              : 'Quelques informations suffisent pour commencer.'}
          </p>

          {/* Role toggle (signup only) */}
          {mode === 'signup' && (
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('parent')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  role === 'parent'
                    ? 'border-brand-500 bg-brand-50 shadow-glow'
                    : 'border-ink-200 hover:border-ink-300 bg-white'
                }`}
              >
                <Home className={`h-5 w-5 mb-2 ${role === 'parent' ? 'text-brand-600' : 'text-ink-400'}`} />
                <p className="font-bold text-ink-900 text-sm">Je suis parent</p>
                <p className="text-xs text-ink-500 mt-0.5">Je cherche un prof</p>
              </button>
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  role === 'teacher'
                    ? 'border-brand-500 bg-brand-50 shadow-glow'
                    : 'border-ink-200 hover:border-ink-300 bg-white'
                }`}
              >
                <BookOpen className={`h-5 w-5 mb-2 ${role === 'teacher' ? 'text-brand-600' : 'text-ink-400'}`} />
                <p className="font-bold text-ink-900 text-sm">Je suis répétiteur</p>
                <p className="text-xs text-ink-500 mt-0.5">Je donne des cours</p>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <Input
                label="Nom complet"
                name="full_name"
                placeholder="Ex : Jean-Marc Fotso"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                leftIcon={<UserIcon className="h-4 w-4" />}
                required
              />
            )}
            <Input
              label="Adresse email"
              type="email"
              name="email"
              placeholder="vous@exemple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Mot de passe"
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="hover:text-ink-600 transition-colors"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              required
            />
            {mode === 'signup' && password.length > 0 && (
              <PasswordStrength password={password} />
            )}
            {mode === 'signup' && (
              <>
                <Input
                  label="Téléphone (optionnel)"
                  name="phone"
                  placeholder="6 90 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="h-4 w-4" />}
                />
                <Select label="Ville" name="city" value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Choisir une ville</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium">
                {error}
              </div>
            )}

            <Button type="submit" fullWidth size="lg" loading={loading}>
              {mode === 'signin' ? 'Se connecter' : 'Créer mon compte'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-600">
            {mode === 'signin' ? (
              <>
                Pas encore de compte ?{' '}
                <button onClick={() => setMode('signup')} className="font-semibold text-brand-700 hover:text-brand-800">
                  Inscrivez-vous
                </button>
              </>
            ) : (
              <>
                Déjà inscrit ?{' '}
                <button onClick={() => setMode('signin')} className="font-semibold text-brand-700 hover:text-brand-800">
                  Connectez-vous
                </button>
              </>
            )}
          </p>

        </div>
      </div>
    </div>
  );
}

function PasswordStrength({ password }: { password: string }) {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  score = Math.min(score, 4);

  const labels = ['Faible', 'Moyen', 'Bon', 'Fort'];
  const colors = ['bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'];

  return (
    <div className="flex items-center gap-2 mt-1.5">
      <div className="flex-1 flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? colors[score - 1] : 'bg-ink-200'}`}
          />
        ))}
      </div>
      {score > 0 && (
        <span className="text-xs font-medium text-ink-600 w-10 text-right">{labels[score - 1]}</span>
      )}
    </div>
  );
}
