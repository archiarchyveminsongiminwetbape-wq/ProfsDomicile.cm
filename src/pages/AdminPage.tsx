import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, GraduationCap, Calendar, Wallet, Check, X, Star, Crown,
  TrendingUp, AlertCircle, Search, Filter, RefreshCw,
  Download,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { createNotification } from '../lib/notifications';
import { Button } from '../components/ui/Button';
import { Card, EmptyState } from '../components/ui/Misc';
import { Avatar, Badge } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { formatFCFA, formatDate, timeAgo } from '../lib/constants';
import type { TeacherWithProfile, Booking, SubscriptionPayment, Profile } from '../lib/types';

type AdminTab = 'overview' | 'teachers' | 'bookings' | 'payments' | 'users';

function exportCSV(stats: Record<string, unknown>) {
  const rows: string[][] = [];
  rows.push(['Type', 'ID', 'Nom', 'Email', 'Role/Statut', 'Ville', 'Date création']);

  const users = (stats.allUsers as Array<Record<string, unknown>>) ?? [];
  users.forEach((u) => {
    rows.push(['Utilisateur', String(u.id ?? ''), String(u.full_name ?? ''), String(u.email ?? ''), String(u.role ?? ''), String(u.city ?? ''), String(u.created_at ?? '')]);
  });

  const teachers = (stats.allTeachers as Array<Record<string, unknown>>) ?? [];
  teachers.forEach((t) => {
    const p = (t.profiles as Record<string, unknown>) ?? {};
    rows.push(['Professeur', String(t.user_id ?? ''), String(p.full_name ?? ''), String(p.email ?? ''), String(t.status ?? ''), String(t.city ?? ''), String(t.created_at ?? '')]);
  });

  const bookings = (stats.allBookings as Array<Record<string, unknown>>) ?? [];
  bookings.forEach((b) => {
    rows.push(['Réservation', String(b.id ?? ''), String((b.parent as Record<string, unknown>)?.full_name ?? ''), String((b.parent as Record<string, unknown>)?.email ?? ''), String(b.status ?? ''), String(b.session_date ?? ''), String(b.created_at ?? '')]);
  });

  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `profsdomicile-export-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminPage() {
  const { session: profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalUsers: 0, teachers: 0, parents: 0, pendingTeachers: 0,
    approvedTeachers: 0, premiumTeachers: 0, totalBookings: 0,
    pendingBookings: 0, confirmedBookings: 0, totalRevenue: 0,
  activeSubscriptions: 0,
  recentSignups: [] as Profile[],
  recentBookings: [] as Booking[],
  recentPayments: [] as SubscriptionPayment[],
  cityDistribution: [] as { city: string; count: number }[],
  subjectDistribution: [] as { subject: string; count: number }[],
  monthlyGrowth: [] as { month: string; count: number }[],
  bookingsByDay: [] as { date: string; count: number }[],
  topTeachers: [] as TeacherWithProfile[],
  revenueByMonth: [] as { month: string; amount: number }[],
  bookingConversionRate: 0,
  averageRating: 0,
  totalReviews: 0,
  teacherApprovalRate: 0,
    pendingApprovals: [] as TeacherWithProfile[],
    allTeachers: [] as TeacherWithProfile[],
    allBookings: [] as Booking[],
    allPayments: [] as SubscriptionPayment[],
    allUsers: [] as Profile[],
  });

  useEffect(() => {
    if (authLoading) return;
    if (!profile) { navigate('/auth?mode=signin'); return; }
    if (profile.role !== 'admin') { navigate('/dashboard'); return; }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, authLoading]);

  async function loadAll() {
    setLoading(true);

    const [{ data: profiles }, { data: teachers }, { data: bookings }, { data: payments }, { data: reviews }] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('teacher_profiles').select('*, profiles!inner(id, email, full_name, phone, city, avatar_url)').order('created_at', { ascending: false }),
      supabase.from('bookings').select('*, teacher:profiles!bookings_teacher_id_fkey(id, full_name, email, avatar_url, city), parent:profiles!bookings_parent_id_fkey(id, full_name, email, avatar_url, city)').order('created_at', { ascending: false }),
      supabase.from('subscription_payments').select('*').order('created_at', { ascending: false }),
      supabase.from('reviews').select('rating'),
    ]);

    const pList = (profiles as Profile[]) ?? [];
    const tList = (teachers as unknown as TeacherWithProfile[]) ?? [];
    const bList = (bookings as Booking[]) ?? [];
    const payList = (payments as SubscriptionPayment[]) ?? [];
    const rList = (reviews as { rating: number }[]) ?? [];

    // City distribution
    const cityMap = new Map<string, number>();
    tList.forEach((t) => {
      const c = t.city ?? t.profiles.city ?? 'Inconnu';
      cityMap.set(c, (cityMap.get(c) ?? 0) + 1);
    });
    const cityDistribution = Array.from(cityMap.entries()).map(([city, count]) => ({ city, count })).sort((a, b) => b.count - a.count).slice(0, 6);

    // Subject distribution
    const subjMap = new Map<string, number>();
    tList.forEach((t) => t.subjects.forEach((s) => subjMap.set(s, (subjMap.get(s) ?? 0) + 1)));
    const subjectDistribution = Array.from(subjMap.entries()).map(([subject, count]) => ({ subject, count })).sort((a, b) => b.count - a.count).slice(0, 6);

    // Monthly growth (signups)
    const monthMap = new Map<string, number>();
    pList.forEach((p) => {
      const m = new Date(p.created_at).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      monthMap.set(m, (monthMap.get(m) ?? 0) + 1);
    });
    const monthlyGrowth = Array.from(monthMap.entries()).map(([month, count]) => ({ month, count })).slice(-6);

    // Bookings by day (last 7)
    const dayMap = new Map<string, number>();
    bList.forEach((b) => {
      const d = b.session_date;
      dayMap.set(d, (dayMap.get(d) ?? 0) + 1);
    });
    const bookingsByDay = Array.from(dayMap.entries()).map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date)).slice(-7);

    // Top teachers (by bookings count)
    const tBookCount = new Map<string, number>();
    bList.forEach((b) => tBookCount.set(b.teacher_id, (tBookCount.get(b.teacher_id) ?? 0) + 1));
    const topTeachers = [...tList].sort((a, b) => (tBookCount.get(b.user_id) ?? 0) - (tBookCount.get(a.user_id) ?? 0)).slice(0, 5);

    // Revenue by month
    const revMap = new Map<string, number>();
    payList.filter((p) => p.status === 'success').forEach((p) => {
      const m = new Date(p.created_at).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      revMap.set(m, (revMap.get(m) ?? 0) + p.amount_fcfa);
    });
    const revenueByMonth = Array.from(revMap.entries()).map(([month, amount]) => ({ month, amount })).slice(-6);

    const pending = tList.filter((t) => t.status === 'pending');
    const approved = tList.filter((t) => t.status === 'approved');
    const confirmedBookings = bList.filter((b) => b.status === 'confirmee');
    const totalRevenue = payList.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount_fcfa, 0);
    const avgRating = rList.length ? rList.reduce((s, r) => s + r.rating, 0) / rList.length : 0;

    setStats({
      totalUsers: pList.length,
      teachers: tList.length,
      parents: pList.filter((p) => p.role === 'parent').length,
      pendingTeachers: pending.length,
      approvedTeachers: approved.length,
      premiumTeachers: tList.filter((t) => t.subscription_active).length,
      totalBookings: bList.length,
      pendingBookings: bList.filter((b) => b.status === 'en_attente').length,
      confirmedBookings: confirmedBookings.length,
      totalRevenue,
      activeSubscriptions: tList.filter((t) => t.subscription_active).length,
      recentSignups: pList.slice(0, 5),
      recentBookings: bList.slice(0, 5),
      recentPayments: payList.slice(0, 5),
      cityDistribution,
      subjectDistribution,
      monthlyGrowth,
      bookingsByDay,
      topTeachers,
      revenueByMonth,
      bookingConversionRate: bList.length ? (confirmedBookings.length / bList.length) * 100 : 0,
      averageRating: avgRating,
      totalReviews: rList.length,
      teacherApprovalRate: tList.length ? (approved.length / tList.length) * 100 : 0,
      pendingApprovals: pending,
      allTeachers: tList,
      allBookings: bList,
      allPayments: payList,
      allUsers: pList,
    });
    setLoading(false);
  }

  async function approveTeacher(id: string, status: 'approved' | 'rejected') {
    await supabase.from('teacher_profiles').update({ status }).eq('user_id', id);
    // Notify the teacher
    const notifType = status === 'approved' ? 'teacher_approved' : 'teacher_rejected';
    const title = status === 'approved' ? 'Profil approuvé !' : 'Profil refusé';
    const body = status === 'approved'
      ? 'Votre profil a été approuvé. Vous êtes maintenant visible dans les recherches.'
      : 'Votre profil n\'a pas été approuvé. Modifiez vos informations et resoumettez.';
    await createNotification(id, notifType, title, body, '/dashboard');
    loadAll();
  }

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-7 w-64 rounded animate-shimmer" />
          <div className="h-6 w-20 rounded animate-shimmer" />
        </div>
        <div className="flex gap-1 mb-6 border-b border-ink-100">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 w-28 rounded animate-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl animate-shimmer" />
          ))}
        </div>
        <div className="mt-6 grid lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl animate-shimmer" />
          ))}
        </div>
      </div>
    );
  }
  if (!profile || profile.role !== 'admin') return null;

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Aperçu', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'teachers', label: 'Professeurs', icon: <GraduationCap className="h-4 w-4" />, badge: stats.pendingTeachers },
    { id: 'bookings', label: 'Réservations', icon: <Calendar className="h-4 w-4" /> },
    { id: 'payments', label: 'Paiements', icon: <Wallet className="h-4 w-4" /> },
    { id: 'users', label: 'Utilisateurs', icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-ink-900 font-display">Espace Administration</h1>
            <Badge color="green">Admin</Badge>
          </div>
          <p className="text-sm text-ink-500 mt-1">Gérez la plateforme en un coup d'œil.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadAll} leftIcon={<RefreshCw className="h-4 w-4" />}>Actualiser</Button>
          <Button variant="outline" onClick={() => exportCSV(stats)} leftIcon={<Download className="h-4 w-4" />}>Exporter CSV</Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar mb-6 border-b border-ink-100">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors relative
              ${tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-800'}`}>
            {t.icon} {t.label}
            {t.badge ? <span className="ml-1 h-5 min-w-5 px-1 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center font-bold">{t.badge}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'overview' && <AdminOverview stats={stats} onApprove={approveTeacher} />}
      {tab === 'teachers' && <AdminTeachers teachers={stats.allTeachers} onApprove={approveTeacher} />}
      {tab === 'bookings' && <AdminBookings bookings={stats.allBookings} />}
      {tab === 'payments' && <AdminPayments payments={stats.allPayments} />}
      {tab === 'users' && <AdminUsers users={stats.allUsers} />}
    </div>
  );
}

function StatCard({ icon, label, value, color, sub }: { icon: React.ReactNode; label: string; value: string | number; color: string; sub?: string }) {
  return (
    <Card className="p-5">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>{icon}</div>
      <p className="text-2xl font-extrabold text-ink-900 font-display">{value}</p>
      <p className="text-sm text-ink-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-ink-400 mt-1">{sub}</p>}
    </Card>
  );
}

function AdminOverview({ stats, onApprove }: { stats: any; onApprove: (id: string, s: 'approved' | 'rejected') => void }) {
  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users className="h-5 w-5" />} label="Utilisateurs" value={stats.totalUsers} color="bg-sky-100 text-sky-700" sub={`${stats.parents} parents · ${stats.teachers} profs`} />
        <StatCard icon={<GraduationCap className="h-5 w-5" />} label="Profs approuvés" value={stats.approvedTeachers} color="bg-brand-100 text-brand-700" sub={`${stats.pendingTeachers} en attente`} />
        <StatCard icon={<Calendar className="h-5 w-5" />} label="Réservations" value={stats.totalBookings} color="bg-amber-100 text-amber-700" sub={`${stats.confirmedBookings} confirmées`} />
        <StatCard icon={<Wallet className="h-5 w-5" />} label="Revenus abonnements" value={formatFCFA(stats.totalRevenue)} color="bg-gold-100 text-gold-600" sub={`${stats.activeSubscriptions} abonnements actifs`} />
      </div>

      {/* Secondary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Taux de conversion" value={`${stats.bookingConversionRate.toFixed(0)}%`} color="bg-emerald-100 text-emerald-700" />
        <StatCard icon={<Star className="h-5 w-5" />} label="Note moyenne" value={stats.averageRating.toFixed(1)} color="bg-gold-100 text-gold-600" sub={`${stats.totalReviews} avis`} />
        <StatCard icon={<Check className="h-5 w-5" />} label="Taux d'approbation" value={`${stats.teacherApprovalRate.toFixed(0)}%`} color="bg-sky-100 text-sky-700" />
        <StatCard icon={<Crown className="h-5 w-5" />} label="Profs premium" value={stats.premiumTeachers} color="bg-gold-100 text-gold-600" />
      </div>

      {/* Pending approvals */}
      {stats.pendingApprovals.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <h3 className="font-bold text-ink-900 font-display">Approbations en attente</h3>
            <Badge color="amber">{stats.pendingApprovals.length}</Badge>
          </div>
          <div className="space-y-3">
            {stats.pendingApprovals.map((t: TeacherWithProfile) => (
              <div key={t.user_id} className="flex items-center gap-4 p-3 rounded-xl bg-amber-50/50 border border-amber-100">
                <Avatar name={t.profiles.full_name} url={t.photo_url ?? t.profiles.avatar_url} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-ink-900 truncate">{t.profiles.full_name}</p>
                  <p className="text-sm text-ink-500">{t.subjects.join(', ') || '—'} · {t.city ?? '—'}</p>
                </div>
                <Button size="sm" onClick={() => onApprove(t.user_id, 'approved')} leftIcon={<Check className="h-4 w-4" />}>Approuver</Button>
                <Button size="sm" variant="outline" onClick={() => onApprove(t.user_id, 'rejected')} leftIcon={<X className="h-4 w-4" />}>Refuser</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Croissance des inscriptions</h3>
          <MiniBarChart data={stats.monthlyGrowth.map((m: any) => ({ label: m.month, value: m.count }))} color="bg-brand-500" />
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Revenus abonnements</h3>
          <MiniBarChart data={stats.revenueByMonth.map((m: any) => ({ label: m.month, value: m.amount / 1000 }))} color="bg-gold-500" suffix="k FCFA" />
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Répartition par ville</h3>
          <MiniBarChart data={stats.cityDistribution.map((c: any) => ({ label: c.city, value: c.count }))} color="bg-sky-500" />
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Matières les plus enseignées</h3>
          <MiniBarChart data={stats.subjectDistribution.map((s: any) => ({ label: s.subject, value: s.count }))} color="bg-emerald-500" />
        </Card>
      </div>

      {/* Top teachers + recent activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Top répétiteurs</h3>
          {stats.topTeachers.length === 0 ? (
            <p className="text-sm text-ink-500">Aucun répétiteur pour le moment.</p>
          ) : (
            <div className="space-y-3">
              {stats.topTeachers.map((t: TeacherWithProfile, i: number) => (
                <div key={t.user_id} className="flex items-center gap-3">
                  <span className="text-sm font-bold text-ink-400 w-5">#{i + 1}</span>
                  <Avatar name={t.profiles.full_name} url={t.photo_url ?? t.profiles.avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-ink-900 text-sm truncate">{t.profiles.full_name}</p>
                    <p className="text-xs text-ink-500">{t.subjects[0] ?? '—'}</p>
                  </div>
                  {t.subscription_active && <Badge color="gold"><Crown className="h-3 w-3" /></Badge>}
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-ink-900 font-display mb-4">Inscriptions récentes</h3>
          {stats.recentSignups.length === 0 ? (
            <p className="text-sm text-ink-500">Aucune inscription.</p>
          ) : (
            <div className="space-y-3">
              {stats.recentSignups.map((u: Profile) => (
                <div key={u.id} className="flex items-center gap-3">
                  <Avatar name={u.full_name} url={u.avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-ink-900 text-sm truncate">{u.full_name}</p>
                    <p className="text-xs text-ink-500">{u.email}</p>
                  </div>
                  <Badge color={u.role === 'admin' ? 'gold' : u.role === 'teacher' ? 'green' : 'gray'}>{u.role}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function MiniBarChart({ data, color, suffix = '' }: { data: { label: string; value: number }[]; color: string; suffix?: string }) {
  if (data.length === 0) return <p className="text-sm text-ink-500">Pas de données.</p>;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-ink-600 w-20 truncate text-right">{d.label}</span>
          <div className="flex-1 h-6 bg-ink-50 rounded-lg overflow-hidden relative">
            <div className={`h-full ${color} rounded-lg transition-all duration-500 flex items-center justify-end pr-2`} style={{ width: `${(d.value / max) * 100}%`, minWidth: '32px' }}>
              <span className="text-xs font-bold text-white">{d.value}{suffix && ` ${suffix}`}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminTeachers({ teachers, onApprove }: { teachers: TeacherWithProfile[]; onApprove: (id: string, s: 'approved' | 'rejected') => void }) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const filtered = teachers.filter((t) => {
    if (filter !== 'all' && t.status !== filter) return false;
    if (search && !t.profiles.full_name?.toLowerCase().includes(search.toLowerCase()) && !t.subjects.join(' ').toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  return (
    <div>
      <Card className="p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <Input placeholder="Rechercher un prof…" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
        <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="sm:w-48">
          <option value="all">Tous les statuts</option>
          <option value="pending">En attente</option>
          <option value="approved">Approuvés</option>
          <option value="rejected">Refusés</option>
        </Select>
      </Card>
      {filtered.length === 0 ? (
        <EmptyState icon={<GraduationCap className="h-6 w-6" />} title="Aucun professeur" />
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <Card key={t.user_id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <Avatar name={t.profiles.full_name} url={t.photo_url ?? t.profiles.avatar_url} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-ink-900 truncate">{t.profiles.full_name}</p>
                  {t.subscription_active && <Badge color="gold"><Crown className="h-3 w-3" /> Premium</Badge>}
                  <Badge color={t.status === 'approved' ? 'green' : t.status === 'pending' ? 'amber' : 'red'}>
                    {t.status === 'approved' ? 'Approuvé' : t.status === 'pending' ? 'En attente' : 'Refusé'}
                  </Badge>
                </div>
                <p className="text-sm text-ink-500 mt-0.5">{t.subjects.join(', ') || '—'} · {t.city ?? '—'} · {formatFCFA(t.tarif_fcfa)}/h</p>
              </div>
              {t.status === 'pending' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onApprove(t.user_id, 'approved')} leftIcon={<Check className="h-4 w-4" />}>Approuver</Button>
                  <Button size="sm" variant="outline" onClick={() => onApprove(t.user_id, 'rejected')} leftIcon={<X className="h-4 w-4" />}>Refuser</Button>
                </div>
              )}
              {t.status === 'approved' && (
                <Button size="sm" variant="ghost" onClick={() => onApprove(t.user_id, 'rejected')}>Suspendre</Button>
              )}
              {t.status === 'rejected' && (
                <Button size="sm" variant="outline" onClick={() => onApprove(t.user_id, 'approved')}>Réapprouver</Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminBookings({ bookings }: { bookings: Booking[] }) {
  if (bookings.length === 0) return <EmptyState icon={<Calendar className="h-6 w-6" />} title="Aucune réservation" />;
  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <Card key={b.id} className="p-4 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-ink-900">{b.parent?.full_name} → {b.teacher?.full_name}</p>
            <p className="text-sm text-ink-500 capitalize">{formatDate(b.session_date)} · {b.session_time} · {b.duration_hours}h</p>
          </div>
          <Badge color={b.status === 'confirmee' ? 'green' : b.status === 'annulee' ? 'red' : 'amber'}>
            {b.status === 'confirmee' ? 'Confirmée' : b.status === 'annulee' ? 'Annulée' : 'En attente'}
          </Badge>
        </Card>
      ))}
    </div>
  );
}

function AdminPayments({ payments }: { payments: SubscriptionPayment[] }) {
  if (payments.length === 0) return <EmptyState icon={<Wallet className="h-6 w-6" />} title="Aucun paiement" />;
  return (
    <div className="space-y-3">
      {payments.map((p) => (
        <Card key={p.id} className="p-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-gold-100 text-gold-600 flex items-center justify-center"><Wallet className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="font-semibold text-ink-900">{formatFCFA(p.amount_fcfa)}</p>
            <p className="text-sm text-ink-500">{p.provider} · {timeAgo(p.created_at)}</p>
          </div>
          <Badge color={p.status === 'success' ? 'green' : p.status === 'pending' ? 'amber' : 'red'}>{p.status}</Badge>
        </Card>
      ))}
    </div>
  );
}

function AdminUsers({ users }: { users: Profile[] }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'parent' | 'teacher'>('all');
  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search && !u.full_name?.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  return (
    <div>
      <Card className="p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <Input placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
        <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)} className="sm:w-48">
          <option value="all">Tous les rôles</option>
          <option value="admin">Admins</option>
          <option value="parent">Parents</option>
          <option value="teacher">Enseignants</option>
        </Select>
      </Card>
      {filtered.length === 0 ? (
        <EmptyState icon={<Users className="h-6 w-6" />} title="Aucun utilisateur" />
      ) : (
        <div className="space-y-2">
          {filtered.map((u) => (
            <Card key={u.id} className="p-4 flex items-center gap-4">
              <Avatar name={u.full_name} url={u.avatar_url} size="md" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink-900 truncate">{u.full_name}</p>
                <p className="text-sm text-ink-500 truncate">{u.email} · {u.city ?? '—'}</p>
              </div>
              <Badge color={u.role === 'admin' ? 'gold' : u.role === 'teacher' ? 'green' : 'gray'}>{u.role}</Badge>
              <span className="text-xs text-ink-400 hidden sm:block">{timeAgo(u.created_at)}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
