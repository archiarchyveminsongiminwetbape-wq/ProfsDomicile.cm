import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, GraduationCap, ShieldCheck, CalendarCheck, MessageSquare,
  Star, ArrowRight, Users, Clock, BadgeCheck, Sparkles, BookOpen, Heart,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Avatar, Badge } from '../components/ui/Avatar';
import { Card } from '../components/ui/Misc';
import { CITIES, SUBJECTS, formatFCFA, ratingStars } from '../lib/constants';
import type { TeacherWithProfile } from '../lib/types';

export function HomePage() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<TeacherWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ teachers: 0, subjects: 0, cities: 0 });
  const [searchCity, setSearchCity] = useState('');
  const [searchSubject, setSearchSubject] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('teacher_profiles')
        .select(`
          *,
          profiles!inner(id, email, full_name, phone, city, avatar_url)
        `)
        .eq('status', 'approved')
        .order('subscription_active', { ascending: false })
        .limit(6);
      setFeatured((data as unknown as TeacherWithProfile[]) ?? []);

      const { count } = await supabase
        .from('teacher_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved');
      setStats({
        teachers: count ?? 0,
        subjects: SUBJECTS.length,
        cities: CITIES.length,
      });
      setLoading(false);
    })();
  }, []);

  function handleSearch() {
    const params = new URLSearchParams();
    if (searchCity) params.set('city', searchCity);
    if (searchSubject) params.set('subject', searchSubject);
    navigate(`/search?${params.toString()}`);
  }

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-700">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 30%, white 1px, transparent 1px), radial-gradient(circle at 80% 70%, white 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
        <div className="relative max-w-7xl mx-auto px-6 pt-20 pb-24 sm:pt-28 sm:pb-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-white text-sm font-medium mb-6 animate-fade-in">
              <Sparkles className="h-4 w-4 text-gold-400" />
              Des répétiteurs vérifiés, partout au Cameroun
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.05] font-display animate-slide-up">
              Le bon prof,
              <br />
              <span className="text-gold-400">à domicile.</span>
            </h1>
            <p className="mt-5 text-lg text-brand-50/90 max-w-2xl leading-relaxed animate-slide-up" style={{ animationDelay: '60ms' }}>
              ProfsDomicile.cm connecte les familles camerounaises avec des répétiteurs qualifiés.
              Réservez un cours en ligne, suivez les progrès de vos enfants, échangez avec le prof —
              le tout en quelques clics.
            </p>

            {/* Search bar */}
            <div className="mt-8 bg-white rounded-2xl shadow-2xl p-3 sm:p-4 flex flex-col sm:flex-row gap-3 animate-slide-up" style={{ animationDelay: '120ms' }}>
              <div className="flex-1 flex items-center gap-2 px-3">
                <MapPin className="h-5 w-5 text-ink-400 shrink-0" />
                <select
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  className="w-full h-11 bg-transparent text-sm text-ink-800 focus:outline-none cursor-pointer"
                >
                  <option value="">Toutes les villes</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="hidden sm:block w-px bg-ink-200" />
              <div className="flex-1 flex items-center gap-2 px-3">
                <BookOpen className="h-5 w-5 text-ink-400 shrink-0" />
                <select
                  value={searchSubject}
                  onChange={(e) => setSearchSubject(e.target.value)}
                  className="w-full h-11 bg-transparent text-sm text-ink-800 focus:outline-none cursor-pointer"
                >
                  <option value="">Toutes les matières</option>
                  {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <Button size="lg" onClick={handleSearch} leftIcon={<Search className="h-5 w-5" />} className="sm:px-8">
                Rechercher
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-brand-50/80 animate-fade-in" style={{ animationDelay: '200ms' }}>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Professeurs vérifiés</span>
              <span className="flex items-center gap-1.5"><CalendarCheck className="h-4 w-4" /> Réservation en ligne</span>
              <span className="flex items-center gap-1.5"><MessageSquare className="h-4 w-4" /> Messagerie intégrée</span>
            </div>
          </div>
        </div>

        {/* Wave */}
        <svg className="absolute bottom-0 left-0 right-0 w-full" viewBox="0 0 1440 80" preserveAspectRatio="none" style={{ height: '60px' }}>
          <path d="M0,40 C320,80 720,0 1440,40 L1440,80 L0,80 Z" fill="#f8fafc" />
        </svg>
      </section>

      {/* STATS */}
      <section className="max-w-7xl mx-auto px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-3 gap-4 sm:gap-6">
          {[
            { icon: <Users className="h-5 w-5" />, value: stats.teachers, label: 'Répétiteurs' },
            { icon: <BookOpen className="h-5 w-5" />, value: stats.subjects, label: 'Matières' },
            { icon: <MapPin className="h-5 w-5" />, value: stats.cities, label: 'Villes' },
          ].map((s, i) => (
            <Card key={i} className="p-5 sm:p-6 flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                {s.icon}
              </div>
              <div>
                <p className="text-2xl font-extrabold text-ink-900 font-display"><CountUp end={s.value} />+</p>
                <p className="text-sm text-ink-500">{s.label}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge color="green">Simple & rapide</Badge>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-ink-900 font-display">Comment ça marche</h2>
          <p className="mt-3 text-ink-600">Trois étapes suffisent pour trouver le répétiteur idéal et réserver un cours.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: <Search className="h-6 w-6" />, title: '1. Recherchez', text: 'Filtrez par ville, matière, niveau et budget pour trouver le prof qui correspond à votre enfant.' },
            { icon: <CalendarCheck className="h-6 w-6" />, title: '2. Réservez', text: 'Consultez le calendrier du prof, choisissez un créneau disponible et réservez en ligne.' },
            { icon: <Heart className="h-6 w-6" />, title: '3. Suivez', text: 'Échangez avec le prof via la messagerie, laissez un avis et suivez les progrès de votre enfant.' },
          ].map((step, i) => (
            <Card key={i} className="p-7 hover:shadow-card transition-shadow group">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                {step.icon}
              </div>
              <h3 className="text-xl font-bold text-ink-900 font-display">{step.title}</h3>
              <p className="mt-2 text-ink-600 leading-relaxed">{step.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FEATURED TEACHERS */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <Badge color="green">Sélection</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-ink-900 font-display">Répétiteurs en vedette</h2>
          </div>
          <Link to="/search" className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
            Voir tout <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 rounded-2xl animate-shimmer" />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <Card className="p-10 text-center">
            <GraduationCap className="h-10 w-10 text-ink-300 mx-auto mb-3" />
            <p className="text-ink-600">Les premiers répétiteurs validés apparaîtront ici.</p>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((t) => (
              <TeacherCard key={t.user_id} teacher={t} />
            ))}
          </div>
        )}
        <div className="mt-8 text-center sm:hidden">
          <Button variant="outline" onClick={() => navigate('/search')} rightIcon={<ArrowRight className="h-4 w-4" />}>
            Voir tous les profs
          </Button>
        </div>
      </section>

      {/* SUBJECTS GRID */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <Badge color="blue">Toutes les matières</Badge>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-ink-900 font-display">Trouvez le bon prof, pour la bonne matière</h2>
          <p className="mt-3 text-ink-600">Du primaire à l'université, nos répétiteurs couvrent toutes les disciplines.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {SUBJECTS.map((s, i) => (
            <button
              key={s}
              onClick={() => navigate(`/search?subject=${encodeURIComponent(s)}`)}
              className="group flex items-center gap-3 p-4 rounded-2xl bg-white border border-ink-100 hover:border-brand-300 hover:shadow-card transition-all text-left"
            >
              <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 group-hover:bg-brand-100 transition-colors">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-ink-800 group-hover:text-brand-700 transition-colors">{s}</span>
            </button>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge color="green">Témoignages</Badge>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-ink-900 font-display">Ils nous font confiance</h2>
          <p className="mt-3 text-ink-600">Des familles camerounaises partagent leur expérience.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: 'Marie Fotso', city: 'Douala', text: 'J\'ai trouvé un excellent prof de maths pour mon fils en Terminale. Il a eu son bac avec mention. Merci ProfsDomicile !', rating: 5 },
            { name: 'Jean-Pierre Kamga', city: 'Yaoundé', text: 'La plateforme est simple et rapide. J\'ai réservé un cours d\'anglais pour ma fille en moins de 5 minutes.', rating: 5 },
            { name: 'Sandra Ngono', city: 'Bafoussam', text: 'En tant que répétitrice, j\'ai reçu mes premières demandes dès la première semaine. L\'abonnement premium vaut le coup.', rating: 4 },
          ].map((t, i) => (
            <Card key={i} className="p-6">
              <div className="flex items-center gap-1 mb-3">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className={`h-4 w-4 ${j < t.rating ? 'fill-gold-400 text-gold-400' : 'text-ink-200'}`} />
                ))}
              </div>
              <p className="text-sm text-ink-700 leading-relaxed italic">"{t.text}"</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm">
                  {t.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-900">{t.name}</p>
                  <p className="text-xs text-ink-500 flex items-center gap-1"><MapPin className="h-3 w-3" /> {t.city}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* BECOME TEACHER CTA */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 to-ink-800 p-8 sm:p-12">
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-gold-500/20 blur-3xl" />
          <div className="relative grid md:grid-cols-2 gap-8 items-center">
            <div>
              <Badge color="gold"><Star className="h-3 w-3" /> Offre Premium</Badge>
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-white font-display">
                Vous êtes répétiteur ?
              </h2>
              <p className="mt-3 text-ink-300 leading-relaxed">
                Inscrivez-vous, souscrivez à l'abonnement premium (5 000 FCFA / mois) et
                apparaissez en tête des résultats de recherche. Notre équipe valide votre profil
                sous 24h.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="gold" size="lg" onClick={() => navigate('/auth?mode=signup&role=teacher')}>
                  Devenir répétiteur
                </Button>
                <Button variant="outline" size="lg" className="bg-white/5 border-white/20 text-white hover:bg-white/10" onClick={() => navigate('/how-it-works')}>
                  En savoir plus
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: <BadgeCheck className="h-5 w-5" />, label: 'Profil vérifié' },
                { icon: <Star className="h-5 w-5" />, label: 'Top des recherches' },
                { icon: <CalendarCheck className="h-5 w-5" />, label: 'Calendrier en ligne' },
                { icon: <MessageSquare className="h-5 w-5" />, label: 'Messagerie parents' },
              ].map((f, i) => (
                <div key={i} className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
                  <div className="h-10 w-10 rounded-xl bg-brand-500/20 text-brand-300 flex items-center justify-center mb-3">
                    {f.icon}
                  </div>
                  <p className="text-white font-semibold text-sm">{f.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function TeacherCard({ teacher, onClick }: { teacher: TeacherWithProfile; onClick?: () => void }) {
  const navigate = useNavigate();
  return (
    <Card className="p-5 hover:shadow-card hover:-translate-y-0.5 transition-all cursor-pointer group" >
      <div onClick={onClick ?? (() => navigate(`/teacher/${teacher.user_id}`))}>
        <div className="flex items-start gap-4">
          <Avatar name={teacher.profiles.full_name} url={teacher.photo_url ?? teacher.profiles.avatar_url} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-ink-900 font-display truncate">{teacher.profiles.full_name}</h3>
              {teacher.subscription_active && (
                <Badge color="gold"><Star className="h-3 w-3" /> Premium</Badge>
              )}
            </div>
            <p className="text-sm text-ink-500 flex items-center gap-1 mt-0.5">
              <MapPin className="h-3.5 w-3.5" />
              {teacher.city ?? teacher.profiles.city ?? '—'}
              {teacher.quartier ? ` · ${teacher.quartier}` : ''}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {teacher.subjects.slice(0, 3).map((s) => (
                <span key={s} className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-xs font-medium">{s}</span>
              ))}
              {teacher.subjects.length > 3 && (
                <span className="px-2 py-0.5 rounded-md bg-ink-100 text-ink-600 text-xs font-medium">
                  +{teacher.subjects.length - 3}
                </span>
              )}
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm text-ink-600 line-clamp-2 min-h-[40px]">
          {teacher.bio ?? 'Aucune description fournie.'}
        </p>
        <div className="mt-4 pt-4 border-t border-ink-100 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-sm">
            <Clock className="h-4 w-4 text-ink-400" />
            <span className="text-ink-500">{teacher.experience_years} an{teacher.experience_years > 1 ? 's' : ''} exp.</span>
          </div>
          <div className="text-right">
            <p className="text-lg font-extrabold text-brand-700 font-display">{formatFCFA(teacher.tarif_fcfa)}</p>
            <p className="text-xs text-ink-500">par heure</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

function CountUp({ end, duration = 1200 }: { end: number; duration?: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (end === 0) return;
    let startTime: number | null = null;
    let raf: number;
    function step(ts: number) {
      if (startTime === null) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) raf = requestAnimationFrame(step);
      else setCount(end);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [end, duration]);
  return <>{count}</>;
}
