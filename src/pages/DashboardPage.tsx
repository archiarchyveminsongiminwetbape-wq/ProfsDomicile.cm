import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar, Clock, MessageSquare, User, BookOpen, MapPin, Star, Crown,
  Check, X, AlertCircle, Wallet, TrendingUp, Plus, Trash2, Edit3, Camera, Loader2, Lock, Heart, Search as SearchIcon,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { customAuth } from '../lib/customAuth';
import { createNotification } from '../lib/notifications';
import { Button } from '../components/ui/Button';
import { Input, Textarea, Select } from '../components/ui/Input';
import { Card, EmptyState, Spinner } from '../components/ui/Misc';
import { Avatar, Badge } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import {
  SUBJECTS, LEVELS, CITIES, DAYS, formatFCFA, formatDate, formatTime,
  timeAgo, SUBSCRIPTION_PRICE_FCFA, SUBSCRIPTION_DURATION_DAYS,
} from '../lib/constants';
import type {
  Booking, TeacherProfile, AvailabilitySlot, SubscriptionPayment,
} from '../lib/types';

type Tab = 'overview' | 'bookings' | 'profile' | 'availability' | 'subscription' | 'messages' | 'favorites';

export function DashboardPage() {
  const { session: profile, loading: authLoading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) ?? 'overview');
  const [loading, setLoading] = useState(true);

  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);

  useEffect(() => {
    if (authLoading) return;
    if (!profile) { navigate('/auth?mode=signin'); return; }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, authLoading]);

  async function loadAll() {
    if (!profile) return;
    setLoading(true);
    if (profile.role === 'teacher') {
      const { data: tp } = await supabase
        .from('teacher_profiles')
        .select('*')
        .eq('user_id', profile.user_id)
        .maybeSingle();
      setTeacherProfile(tp as TeacherProfile);

      const { data: bks } = await supabase
        .from('bookings')
        .select('*, teacher:profiles!bookings_teacher_id_fkey(id, full_name, email, phone, avatar_url, city), parent:profiles!bookings_parent_id_fkey(id, full_name, email, phone, avatar_url, city)')
        .eq('teacher_id', profile.user_id)
        .order('created_at', { ascending: false });
      setBookings((bks as Booking[]) ?? []);

      const { data: av } = await supabase
        .from('teacher_availability')
        .select('*')
        .eq('teacher_id', profile.user_id)
        .order('day_of_week', { ascending: true });
      setAvailability((av as AvailabilitySlot[]) ?? []);

      const { data: pays } = await supabase
        .from('subscription_payments')
        .select('*')
        .eq('teacher_id', profile.user_id)
        .order('created_at', { ascending: false });
      setPayments((pays as SubscriptionPayment[]) ?? []);
    } else if (profile.role === 'parent') {
      const { data: bks } = await supabase
        .from('bookings')
        .select('*, teacher:profiles!bookings_teacher_id_fkey(id, full_name, email, phone, avatar_url, city), parent:profiles!bookings_parent_id_fkey(id, full_name, email, phone, avatar_url, city)')
        .eq('parent_id', profile.user_id)
        .order('created_at', { ascending: false });
      setBookings((bks as Booking[]) ?? []);
    }
    setLoading(false);
  }

  function changeTab(t: Tab) {
    setTab(t);
    const next = new URLSearchParams(params);
    next.set('tab', t);
    setParams(next, { replace: true });
  }

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-16 w-16 rounded-full animate-shimmer" />
          <div className="space-y-2">
            <div className="h-6 w-48 rounded animate-shimmer" />
            <div className="h-4 w-32 rounded animate-shimmer" />
          </div>
        </div>
        <div className="flex gap-1 mb-6 border-b border-ink-100">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 w-28 rounded animate-shimmer" />
          ))}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl animate-shimmer" />
          ))}
        </div>
        <div className="mt-6 h-64 rounded-2xl animate-shimmer" />
      </div>
    );
  }
  if (!profile) return null;

  const isTeacher = profile.role === 'teacher';
  const isParent = profile.role === 'parent';

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Aperçu', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'bookings', label: isTeacher ? 'Demandes reçues' : 'Mes réservations', icon: <Calendar className="h-4 w-4" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
    ...(isTeacher ? [
      { id: 'profile' as Tab, label: 'Mon profil prof', icon: <User className="h-4 w-4" /> },
      { id: 'availability' as Tab, label: 'Disponibilités', icon: <Clock className="h-4 w-4" /> },
      { id: 'subscription' as Tab, label: 'Abonnement', icon: <Crown className="h-4 w-4" /> },
    ] : []),
    ...(isParent ? [{ id: 'favorites' as Tab, label: 'Favoris', icon: <Heart className="h-4 w-4" /> }] : []),
    ...(isParent ? [{ id: 'profile' as Tab, label: 'Mon profil', icon: <User className="h-4 w-4" /> }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Avatar name={profile.full_name} url={profile.avatar_url} size="lg" />
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900 font-display">Bonjour, {profile.full_name?.split(' ')[0]}</h1>
          <p className="text-sm text-ink-500">
            {isTeacher ? 'Espace répétiteur' : isParent ? 'Espace parent' : 'Espace administrateur'}
          </p>
        </div>
      </div>

      {/* Teacher status banner */}
      {isTeacher && teacherProfile && (
        <TeacherStatusBanner teacherProfile={teacherProfile} onTabChange={changeTab} />
      )}

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar mb-6 border-b border-ink-100">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => changeTab(t.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors
              ${tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-800'}`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab profile={profile} bookings={bookings} teacherProfile={teacherProfile} payments={payments} />}
      {tab === 'bookings' && <BookingsTab bookings={bookings} isTeacher={isTeacher} onUpdate={loadAll} />}
      {tab === 'profile' && <ProfileTab profile={profile} teacherProfile={teacherProfile} onUpdated={async () => { await loadAll(); await refreshProfile(); }} />}
      {tab === 'availability' && <AvailabilityTab teacherId={profile.user_id} availability={availability} onChange={loadAll} />}
      {tab === 'subscription' && <SubscriptionTab teacherProfile={teacherProfile} payments={payments} onPaid={loadAll} />}
      {tab === 'favorites' && <FavoritesTab parentId={profile.user_id} />}
      {tab === 'messages' && (
        <Card className="p-10 text-center">
          <MessageSquare className="h-8 w-8 text-ink-300 mx-auto mb-3" />
          <p className="text-ink-600 mb-4">Accédez à toutes vos conversations avec les {isTeacher ? 'parents' : 'répétiteurs'}.</p>
          <Button onClick={() => navigate('/messages')}>Ouvrir la messagerie</Button>
        </Card>
      )}
    </div>
  );
}

function TeacherStatusBanner({ teacherProfile, onTabChange }: { teacherProfile: TeacherProfile; onTabChange: (t: Tab) => void }) {
  if (teacherProfile.status === 'approved' && teacherProfile.subscription_active) return null;
  return (
    <div className={`mb-5 rounded-2xl p-4 flex items-center gap-3 ${
      teacherProfile.status === 'pending' ? 'bg-amber-50 border border-amber-200' :
      teacherProfile.status === 'rejected' ? 'bg-red-50 border border-red-200' :
      'bg-sky-50 border border-sky-200'
    }`}>
      <AlertCircle className={`h-5 w-5 shrink-0 ${
        teacherProfile.status === 'pending' ? 'text-amber-600' :
        teacherProfile.status === 'rejected' ? 'text-red-600' : 'text-sky-600'
      }`} />
      <div className="flex-1 text-sm">
        {teacherProfile.status === 'pending' && (
          <p className="text-amber-800"><strong>Profil en attente de validation.</strong> L'admin examine votre profil. Vous recevrez un retour sous 24h.</p>
        )}
        {teacherProfile.status === 'rejected' && (
          <p className="text-red-800"><strong>Profil refusé.</strong> Modifiez vos informations et soumettez à nouveau.</p>
        )}
        {teacherProfile.status === 'approved' && !teacherProfile.subscription_active && (
          <p className="text-sky-800"><strong>Profil validé !</strong> Souscrivez à l'abonnement premium pour apparaître dans les recherches.</p>
        )}
      </div>
      {(teacherProfile.status === 'rejected' || (teacherProfile.status === 'approved' && !teacherProfile.subscription_active)) && (
        <Button size="sm" variant={teacherProfile.status === 'approved' ? 'gold' : 'outline'}
          onClick={() => onTabChange(teacherProfile.status === 'approved' ? 'subscription' : 'profile')}>
          {teacherProfile.status === 'approved' ? "S'abonner" : 'Modifier mon profil'}
        </Button>
      )}
    </div>
  );
}

function OverviewTab({ profile, bookings, teacherProfile, payments }: {
  profile: { role: string; user_id: string };
  bookings: Booking[];
  teacherProfile: TeacherProfile | null;
  payments: SubscriptionPayment[];
}) {
  const pending = bookings.filter((b) => b.status === 'en_attente');
  const confirmed = bookings.filter((b) => b.status === 'confirmee');
  const revenue = confirmed.reduce((s, b) => s + (teacherProfile?.tarif_fcfa ?? 0) * b.duration_hours, 0);

  const stats = profile.role === 'teacher' ? [
    { icon: <Calendar className="h-5 w-5" />, label: 'Demandes en attente', value: pending.length, color: 'amber' },
    { icon: <Check className="h-5 w-5" />, label: 'Cours confirmés', value: confirmed.length, color: 'green' },
    { icon: <Wallet className="h-5 w-5" />, label: 'Revenus estimés', value: formatFCFA(revenue), color: 'blue' },
  { icon: <Crown className="h-5 w-5" />, label: 'Abonnement', value: teacherProfile?.subscription_active ? 'Actif' : 'Inactif', color: teacherProfile?.subscription_active ? 'gold' : 'gray' },
  ] : [
    { icon: <Calendar className="h-5 w-5" />, label: 'Réservations en attente', value: pending.length, color: 'amber' },
    { icon: <Check className="h-5 w-5" />, label: 'Cours confirmés', value: confirmed.length, color: 'green' },
    { icon: <Clock className="h-5 w-5" />, label: 'Total réservations', value: bookings.length, color: 'blue' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <Card key={i} className="p-5">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${
              s.color === 'amber' ? 'bg-amber-100 text-amber-700' :
              s.color === 'green' ? 'bg-brand-100 text-brand-700' :
              s.color === 'blue' ? 'bg-sky-100 text-sky-700' :
              s.color === 'gold' ? 'bg-gold-100 text-gold-600' : 'bg-ink-100 text-ink-600'
            }`}>
              {s.icon}
            </div>
            <p className="text-2xl font-extrabold text-ink-900 font-display">{s.value}</p>
            <p className="text-sm text-ink-500 mt-0.5">{s.label}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <h3 className="font-bold text-ink-900 font-display mb-4">Dernières réservations</h3>
        {bookings.length === 0 ? (
          <EmptyState icon={<Calendar className="h-6 w-6" />} title="Aucune réservation" description="Vos demandes de cours apparaîtront ici." />
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 5).map((b) => (
              <BookingRow key={b.id} booking={b} isTeacher={profile.role === 'teacher'} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function BookingsTab({ bookings, isTeacher, onUpdate }: { bookings: Booking[]; isTeacher: boolean; onUpdate: () => void }) {
  const [filter, setFilter] = useState<'all' | 'en_attente' | 'confirmee' | 'annulee'>('all');
  async function updateStatus(id: string, status: Booking['status']) {
    const { data: booking } = await supabase.from('bookings')
      .select('parent_id, teacher_id, session_date, session_time')
      .eq('id', id).maybeSingle();
    await supabase.from('bookings').update({ status }).eq('id', id);
    // Notify the other party
    if (booking) {
      const otherId = isTeacher ? (booking as Record<string, unknown>).parent_id as string : (booking as Record<string, unknown>).teacher_id as string;
      const notifType = status === 'confirmee' ? 'booking_confirmed' : 'booking_cancelled';
      const title = status === 'confirmee' ? 'Réservation confirmée' : 'Réservation annulée';
      const body = `${(booking as Record<string, unknown>).session_date} à ${(booking as Record<string, unknown>).session_time}`;
      await createNotification(otherId, notifType, title, body, '/dashboard?tab=bookings');
    }
    onUpdate();
  }
  if (bookings.length === 0) {
    return <EmptyState icon={<Calendar className="h-6 w-6" />} title="Aucune réservation" description={isTeacher ? "Vous n'avez pas encore reçu de demandes." : "Vous n'avez pas encore réservé de cours."} />;
  }
  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);
  const counts = {
    all: bookings.length,
    en_attente: bookings.filter((b) => b.status === 'en_attente').length,
    confirmee: bookings.filter((b) => b.status === 'confirmee').length,
    annulee: bookings.filter((b) => b.status === 'annulee').length,
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {([
          { key: 'all', label: 'Toutes', count: counts.all },
          { key: 'en_attente', label: 'En attente', count: counts.en_attente },
          { key: 'confirmee', label: 'Confirmées', count: counts.confirmee },
          { key: 'annulee', label: 'Annulées', count: counts.annulee },
        ] as const).map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f.key ? 'bg-brand-600 text-white' : 'bg-white border border-ink-200 text-ink-700 hover:bg-ink-50'
            }`}
          >
            {f.label} <span className="ml-1 opacity-70">{f.count}</span>
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="text-sm text-ink-500 py-8 text-center">Aucune réservation dans cette catégorie.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <Card key={b.id} className="p-5">
              <BookingRow booking={b} isTeacher={isTeacher} onAction={updateStatus} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function BookingRow({ booking, isTeacher, onAction }: { booking: Booking; isTeacher: boolean; onAction?: (id: string, s: Booking['status']) => void }) {
  const other = isTeacher ? booking.parent : booking.teacher;
  const statusColor = booking.status === 'confirmee' ? 'green' : booking.status === 'annulee' ? 'red' : 'amber';
  const statusLabel = booking.status === 'confirmee' ? 'Confirmée' : booking.status === 'annulee' ? 'Annulée' : 'En attente';
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
      <Avatar name={other?.full_name} url={other?.avatar_url} size="md" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-ink-900 truncate">{other?.full_name ?? '—'}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-500 mt-0.5">
          <span className="flex items-center gap-1 capitalize"><Calendar className="h-3 w-3" /> {formatDate(booking.session_date)}</span>
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {booking.session_time}</span>
          <span>{booking.duration_hours}h</span>
          {booking.student_name && <span>· Élève : {booking.student_name}</span>}
        </div>
        {booking.message && <p className="text-sm text-ink-600 mt-1.5 line-clamp-2">"{booking.message}"</p>}
      </div>
      <div className="flex items-center gap-2">
        <Badge color={statusColor as 'green' | 'red' | 'amber'}>{statusLabel}</Badge>
        {isTeacher && booking.status === 'en_attente' && onAction && (
          <>
            <Button size="sm" variant="primary" onClick={() => onAction(booking.id, 'confirmee')} leftIcon={<Check className="h-4 w-4" />}>Accepter</Button>
            <Button size="sm" variant="outline" onClick={() => onAction(booking.id, 'annulee')} leftIcon={<X className="h-4 w-4" />}>Refuser</Button>
          </>
        )}
        {!isTeacher && booking.status === 'en_attente' && onAction && (
          <Button size="sm" variant="ghost" onClick={() => onAction(booking.id, 'annulee')}>Annuler</Button>
        )}
      </div>
    </div>
  );
}

function ProfileTab({ profile, teacherProfile, onUpdated }: {
  profile: { user_id: string; email: string; full_name: string | null; phone: string | null; city: string | null; avatar_url: string | null; role: string };
  teacherProfile: TeacherProfile | null;
  onUpdated: () => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Teacher-specific
  const [subjects, setSubjects] = useState<string[]>(teacherProfile?.subjects ?? []);
  const [levels, setLevels] = useState<string[]>(teacherProfile?.levels ?? []);
  const [quartier, setQuartier] = useState(teacherProfile?.quartier ?? '');
  const [tarif, setTarif] = useState(teacherProfile?.tarif_fcfa ?? 0);
  const [diplomas, setDiplomas] = useState(teacherProfile?.diplomas ?? '');
  const [experience, setExperience] = useState(teacherProfile?.experience_years ?? 0);
  const [bio, setBio] = useState(teacherProfile?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function toggle(arr: string[], v: string, setter: (a: string[]) => void) {
    setter(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  }

  async function handlePhotoUpload(file: File) {
    setPhotoError(null);
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('L\'image dépasse 5 Mo. Choisissez un fichier plus léger.');
      return;
    }
    setPhotoUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${profile.user_id}/avatar-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (upErr) {
      setPhotoUploading(false);
      setPhotoError('Erreur lors de l\'envoi de l\'image. Réessayez.');
      return;
    }
    const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
    const url = pub.publicUrl;
    await supabase.from('profiles').update({ avatar_url: url }).eq('id', profile.user_id);
    if (teacherProfile) {
      await supabase.from('teacher_profiles').update({ photo_url: url }).eq('user_id', profile.user_id);
    }
    setAvatarUrl(url);
    setPhotoUploading(false);
    onUpdated();
  }

  async function save() {
    setSaving(true);
    await supabase.from('profiles').update({ full_name: fullName, phone, city }).eq('id', profile.user_id);
    if (profile.role === 'teacher') {
      const updateData: Record<string, unknown> = {
        subjects, levels, quartier, tarif_fcfa: Number(tarif), diplomas, experience_years: Number(experience), bio, city,
      };
      if (teacherProfile?.status === 'rejected') {
        updateData.status = 'pending';
      }
      await supabase.from('teacher_profiles').update(updateData).eq('user_id', profile.user_id);
    }
    setSaving(false);
    setSaved(true);
    onUpdated();
    setTimeout(() => setSaved(false), 2500);
  }

  // Password change
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);

  async function changePassword() {
    setPwdError(null);
    if (newPwd.length < 6) { setPwdError('Le nouveau mot de passe doit faire au moins 6 caractères.'); return; }
    if (newPwd !== confirmPwd) { setPwdError('Les mots de passe ne correspondent pas.'); return; }
    setPwdLoading(true);
    const { error } = await customAuth.changePassword(currentPwd, newPwd);
    setPwdLoading(false);
    if (error) { setPwdError(error); return; }
    setPwdSuccess(true);
    setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
    setTimeout(() => { setPwdSuccess(false); setShowPwdModal(false); }, 1500);
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className="p-6">
        <h3 className="font-bold text-ink-900 font-display mb-4">Photo de profil</h3>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <Avatar name={fullName} url={avatarUrl} size="xl" className="ring-4 ring-brand-50" />
          <div className="flex-1 text-center sm:text-left">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handlePhotoUpload(f);
                e.target.value = '';
              }}
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} loading={photoUploading} leftIcon={<Camera className="h-4 w-4" />}>
              {photoUploading ? 'Envoi en cours…' : 'Changer la photo'}
            </Button>
            <p className="text-xs text-ink-500 mt-2">JPG, PNG ou WebP — 5 Mo max. La photo s\'affiche sur votre profil public.</p>
            {photoError && (
              <p className="mt-2 text-xs text-red-600 font-medium flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4" /> {photoError}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-bold text-ink-900 font-display mb-4">Informations personnelles</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label="Nom complet" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email" value={profile.email} disabled />
          <Input label="Téléphone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Select label="Ville" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">Choisir</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
      </Card>

      {profile.role === 'teacher' && (
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Profil enseignant</h3>
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-ink-700 mb-2">Matières enseignées</p>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map((s) => (
                  <button key={s} type="button" onClick={() => toggle(subjects, s, setSubjects)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      subjects.includes(s) ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'
                    }`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-ink-700 mb-2">Niveaux</p>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <button key={l} type="button" onClick={() => toggle(levels, l, setLevels)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      levels.includes(l) ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'
                    }`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Quartier" value={quartier} onChange={(e) => setQuartier(e.target.value)} />
              <Input label="Tarif par heure (FCFA)" type="number" value={tarif} onChange={(e) => setTarif(Number(e.target.value))} />
              <Input label="Diplômes" value={diplomas} onChange={(e) => setDiplomas(e.target.value)} placeholder="Ex : Licence Maths, ENS" />
              <Input label="Années d'expérience" type="number" value={experience} onChange={(e) => setExperience(Number(e.target.value))} />
            </div>
            <Textarea label="Bio / Présentation" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Présentez-vous aux parents…" />
          </div>
        </Card>
      )}

      <Card className="p-6">
        <h3 className="font-bold text-ink-900 font-display mb-4">Sécurité</h3>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-ink-100 text-ink-600 flex items-center justify-center">
            <Lock className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-ink-800">Mot de passe</p>
            <p className="text-xs text-ink-500">Modifiez votre mot de passe régulièrement.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowPwdModal(true)}>Changer</Button>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={save} loading={saving}>Enregistrer</Button>
        {saved && <span className="text-sm text-brand-700 font-medium flex items-center gap-1"><Check className="h-4 w-4" /> Enregistré</span>}
      </div>

      <Modal open={showPwdModal} onClose={() => setShowPwdModal(false)} title="Changer le mot de passe"
        footer={<><Button variant="ghost" onClick={() => setShowPwdModal(false)}>Annuler</Button><Button onClick={changePassword} loading={pwdLoading}>{pwdSuccess ? 'Modifié !' : 'Confirmer'}</Button></>}>
        <div className="space-y-4">
          <Input label="Mot de passe actuel" type="password" value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} />
          <Input label="Nouveau mot de passe" type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
          <Input label="Confirmer le nouveau mot de passe" type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
          {pwdError && <p className="text-sm text-red-600 flex items-center gap-1.5"><AlertCircle className="h-4 w-4" /> {pwdError}</p>}
          {pwdSuccess && <p className="text-sm text-brand-700 flex items-center gap-1.5"><Check className="h-4 w-4" /> Mot de passe modifié avec succès</p>}
        </div>
      </Modal>
    </div>
  );
}

function AvailabilityTab({ teacherId, availability, onChange }: { teacherId: string; availability: AvailabilitySlot[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AvailabilitySlot | null>(null);
  const [form, setForm] = useState({
    is_recurring: true,
    day_of_week: 1,
    specific_date: '',
    start_time: '08:00',
    end_time: '10:00',
  });

  function openNew() {
    setEditing(null);
    setForm({ is_recurring: true, day_of_week: 1, specific_date: '', start_time: '08:00', end_time: '10:00' });
    setOpen(true);
  }
  function openEdit(s: AvailabilitySlot) {
    setEditing(s);
    setForm({
      is_recurring: s.is_recurring,
      day_of_week: s.day_of_week ?? 1,
      specific_date: s.specific_date ?? '',
      start_time: s.start_time,
      end_time: s.end_time,
    });
    setOpen(true);
  }

  async function save() {
    const payload = {
      teacher_id: teacherId,
      is_recurring: form.is_recurring,
      day_of_week: form.is_recurring ? Number(form.day_of_week) : null,
      specific_date: form.is_recurring ? null : form.specific_date,
      start_time: form.start_time,
      end_time: form.end_time,
    };
    if (editing) {
      await supabase.from('teacher_availability').update(payload).eq('id', editing.id);
    } else {
      await supabase.from('teacher_availability').insert(payload);
    }
    setOpen(false);
    onChange();
  }

  async function remove(id: string) {
    await supabase.from('teacher_availability').delete().eq('id', id);
    onChange();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-ink-900 font-display">Mes disponibilités</h3>
          <p className="text-sm text-ink-500">Définissez les créneaux où vous êtes disponible pour donner des cours.</p>
        </div>
        <Button onClick={openNew} leftIcon={<Plus className="h-4 w-4" />}>Ajouter un créneau</Button>
      </div>

      {availability.length === 0 ? (
        <EmptyState icon={<Clock className="h-6 w-6" />} title="Aucune disponibilité" description="Ajoutez vos premiers créneaux pour que les parents puissent réserver." action={<Button onClick={openNew} leftIcon={<Plus className="h-4 w-4" />}>Ajouter un créneau</Button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {availability.map((s) => (
            <Card key={s.id} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-ink-900 text-sm">
                  {s.is_recurring ? DAYS[s.day_of_week ?? 0] : formatDate(s.specific_date!)}
                </p>
                <p className="text-sm text-ink-600">{s.start_time} – {s.end_time}</p>
                <Badge color={s.is_recurring ? 'blue' : 'amber'} className="mt-1">{s.is_recurring ? 'Hebdomadaire' : 'Ponctuel'}</Badge>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(s)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-500 hover:bg-ink-100"><Edit3 className="h-4 w-4" /></button>
                <button onClick={() => remove(s.id)} className="h-8 w-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Modifier le créneau' : 'Nouveau créneau'}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button onClick={save}>Enregistrer</Button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setForm({ ...form, is_recurring: true })} className={`p-3 rounded-xl border-2 text-sm font-medium ${form.is_recurring ? 'border-brand-500 bg-brand-50' : 'border-ink-200'}`}>Hebdomadaire</button>
            <button onClick={() => setForm({ ...form, is_recurring: false })} className={`p-3 rounded-xl border-2 text-sm font-medium ${!form.is_recurring ? 'border-brand-500 bg-brand-50' : 'border-ink-200'}`}>Date ponctuelle</button>
          </div>
          {form.is_recurring ? (
            <Select label="Jour" value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: Number(e.target.value) })}>
              {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </Select>
          ) : (
            <Input label="Date" type="date" value={form.specific_date} onChange={(e) => setForm({ ...form, specific_date: e.target.value })} />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Heure de début" type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
            <Input label="Heure de fin" type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
          </div>
        </div>
      </Modal>
    </div>
  );
}

function SubscriptionTab({ teacherProfile, payments, onPaid }: { teacherProfile: TeacherProfile | null; payments: SubscriptionPayment[]; onPaid: () => void }) {
  const [paying, setPaying] = useState(false);
  const [provider, setProvider] = useState<'campay' | 'mobile_money'>('mobile_money');
  const active = teacherProfile?.subscription_active;
  const expires = teacherProfile?.subscription_expires_at;

  async function subscribe() {
    if (!teacherProfile) return;
    setPaying(true);
    // Simulate payment (in production: Campay/Stripe webhook)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + SUBSCRIPTION_DURATION_DAYS);

    await supabase.from('subscription_payments').insert({
      teacher_id: teacherProfile.user_id,
      amount_fcfa: SUBSCRIPTION_PRICE_FCFA,
      provider,
      status: 'success',
    });
    await supabase.from('teacher_profiles').update({
      subscription_active: true,
      subscription_expires_at: expiresAt.toISOString(),
    }).eq('user_id', teacherProfile.user_id);
    setPaying(false);
    onPaid();
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className={`p-6 ${active ? 'bg-gradient-to-br from-gold-50 to-amber-50 border-gold-200' : ''}`}>
        <div className="flex items-start gap-4">
          <div className={`h-14 w-14 rounded-2xl flex items-center justify-center ${active ? 'bg-gradient-to-br from-gold-400 to-gold-600 text-white' : 'bg-ink-100 text-ink-500'}`}>
            <Crown className="h-7 w-7" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-ink-900 font-display">Abonnement Premium</h3>
            <p className="text-sm text-ink-600 mt-1">
              {active
                ? `Votre abonnement est actif jusqu'au ${expires ? formatDate(expires) : '—'}.`
                : "Souscrivez pour apparaître en tête des recherches et débloquer toutes les fonctionnalités."}
            </p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-900 font-display">{formatFCFA(SUBSCRIPTION_PRICE_FCFA)}</span>
              <span className="text-ink-500">/ mois</span>
            </div>
          </div>
          {!active && <Button variant="gold" loading={paying} onClick={subscribe}>S'abonner</Button>}
        </div>

        {!active && (
          <div className="mt-5 pt-5 border-t border-ink-100">
            <p className="text-sm font-medium text-ink-700 mb-2">Mode de paiement</p>
            <div className="grid grid-cols-2 gap-2">
              {(['mobile_money', 'campay'] as const).map((p) => (
                <button key={p} onClick={() => setProvider(p)}
                  className={`p-3 rounded-xl border-2 text-sm font-medium capitalize ${provider === p ? 'border-brand-500 bg-brand-50' : 'border-ink-200'}`}>
                  {p === 'mobile_money' ? 'Mobile Money (MTN/Orange)' : 'Campay'}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-500 mt-2">Paiement simulé pour la démo. En production, un webhook Campay/Stripe confirmerait la transaction.</p>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="font-bold text-ink-900 font-display mb-4">Avantages Premium</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            'Apparition en tête des résultats',
            'Badge Premium doré sur votre profil',
            'Calendrier de réservation illimité',
            'Messagerie prioritaire',
            'Statistiques de visites',
            'Support dédié',
          ].map((b, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-ink-700">
              <div className="h-6 w-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center"><Check className="h-4 w-4" /></div>
              {b}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-bold text-ink-900 font-display mb-4">Historique des paiements</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-ink-500">Aucun paiement enregistré.</p>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-ink-100 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-ink-900">{formatFCFA(p.amount_fcfa)}</p>
                  <p className="text-xs text-ink-500">{p.provider} · {timeAgo(p.created_at)}</p>
                </div>
                <Badge color={p.status === 'success' ? 'green' : p.status === 'pending' ? 'amber' : 'red'}>{p.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function FavoritesTab({ parentId }: { parentId: string }) {
  const [favorites, setFavorites] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from('favorites')
        .select(`
          id, teacher_id, created_at,
          teacher:profiles!favorites_teacher_id_fkey(id, full_name, avatar_url, city)
        `)
        .eq('parent_id', parentId)
        .order('created_at', { ascending: false });
      setFavorites((data as Array<Record<string, unknown>>) ?? []);
      setLoading(false);
    }
    load();
  }, [parentId]);

  async function removeFav(teacherId: string) {
    await supabase.from('favorites').delete().eq('parent_id', parentId).eq('teacher_id', teacherId);
    setFavorites((prev) => prev.filter((f) => f.teacher_id !== teacherId));
  }

  if (loading) return <Spinner className="mx-auto mt-12" />;

  return (
    <div>
      <h3 className="font-bold text-ink-900 font-display mb-4">Mes professeurs favoris</h3>
      {favorites.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Aucun favori"
          description="Ajoutez des professeurs à vos favoris depuis leur profil en cliquant sur le cœur."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favorites.map((f) => {
            const teacher = f.teacher as Record<string, unknown> | null;
            return (
              <Card key={f.id as string} className="p-4 flex items-center gap-3">
                <Avatar name={teacher?.full_name as string} url={teacher?.avatar_url as string} size="md" />
                <div className="flex-1 min-w-0">
                  <Link to={`/teacher/${f.teacher_id as string}`} className="font-semibold text-ink-900 text-sm hover:text-brand-600 truncate block">
                    {teacher?.full_name as string}
                  </Link>
                  <p className="text-xs text-ink-500">{teacher?.city as string ?? '—'}</p>
                </div>
                <button
                  onClick={() => removeFav(f.teacher_id as string)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}