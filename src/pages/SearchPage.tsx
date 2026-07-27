import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, BookOpen, SlidersHorizontal, X, Star, Crown, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TeacherCard } from './HomePage';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card, EmptyState, Spinner } from '../components/ui/Misc';
import { CITIES, SUBJECTS, LEVELS, formatFCFA } from '../lib/constants';
import type { TeacherWithProfile } from '../lib/types';

const PAGE_SIZE = 9;

export function SearchPage() {
  const [params] = useSearchParams();
  const [teachers, setTeachers] = useState<TeacherWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const [city, setCity] = useState(params.get('city') ?? '');
  const [subject, setSubject] = useState(params.get('subject') ?? '');
  const [level, setLevel] = useState('');
  const [quartier, setQuartier] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<'premium' | 'price_asc' | 'price_desc' | 'experience' | 'rating'>('premium');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('teacher_profiles')
      .select(`
        *,
        profiles!inner(id, email, full_name, phone, city, avatar_url)
      `)
      .eq('status', 'approved');

    if (city) query = query.eq('city', city);
    if (subject) query = query.contains('subjects', [subject]);
    if (level) query = query.contains('levels', [level]);
    if (quartier) query = query.ilike('quartier', `%${quartier}%`);
    if (maxPrice) query = query.lte('tarif_fcfa', Number(maxPrice));

    if (sort === 'premium') query = query.order('subscription_active', { ascending: false }).order('tarif_fcfa');
    if (sort === 'price_asc') query = query.order('tarif_fcfa', { ascending: true });
    if (sort === 'price_desc') query = query.order('tarif_fcfa', { ascending: false });
    if (sort === 'experience') query = query.order('experience_years', { ascending: false });
    if (sort === 'rating') query = query.order('avg_rating', { ascending: false }).order('subscription_active', { ascending: false });

    const { data } = await query;
    let list = (data as unknown as TeacherWithProfile[]) ?? [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.profiles.full_name?.toLowerCase().includes(q) ||
          t.subjects.some((s) => s.toLowerCase().includes(q)) ||
          t.bio?.toLowerCase().includes(q)
      );
    }
    setTeachers(list);
    setLoading(false);
    setPage(1);
  }, [city, subject, level, quartier, maxPrice, sort, search]);

  useEffect(() => { load(); }, [load]);

  function resetFilters() {
    setCity(''); setSubject(''); setLevel(''); setQuartier(''); setMaxPrice(''); setSort('premium'); setSearch('');
  }

  const activeFilters = [city, subject, level, quartier, maxPrice].filter(Boolean).length;
  const totalPages = Math.ceil(teachers.length / PAGE_SIZE);
  const pagedTeachers = teachers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-ink-900 font-display">Trouver un répétiteur</h1>
        <p className="mt-1.5 text-ink-600">
          {loading ? 'Recherche en cours…' : `${teachers.length} répétiteur${teachers.length > 1 ? 's' : ''} disponible${teachers.length > 1 ? 's' : ''}`}
        </p>
      </div>

      {/* Search bar */}
      <Card className="p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Rechercher par nom, matière, mot-clé…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="flex gap-3 flex-wrap">
            <Select value={city} onChange={(e) => setCity(e.target.value)} className="min-w-[140px]">
              <option value="">Toutes les villes</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={subject} onChange={(e) => setSubject(e.target.value)} className="min-w-[160px]">
              <option value="">Toutes matières</option>
              {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Button variant="outline" onClick={() => setShowFilters((v) => !v)} leftIcon={<SlidersHorizontal className="h-4 w-4" />}>
              Filtres
              {activeFilters > 0 && (
                <span className="ml-1.5 h-5 w-5 rounded-full bg-brand-600 text-white text-xs flex items-center justify-center">
                  {activeFilters}
                </span>
              )}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-ink-100 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-in">
            <Select label="Niveau" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">Tous niveaux</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </Select>
            <Input
              label="Quartier"
              type="text"
              placeholder="Ex : Bonanjo"
              value={quartier}
              onChange={(e) => setQuartier(e.target.value)}
              leftIcon={<MapPin className="h-4 w-4" />}
            />
            <Input
              label="Prix max (FCFA/h)"
              type="number"
              placeholder="Ex : 5000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              leftIcon={<span className="text-xs font-bold">FCFA</span>}
            />
            <Select label="Trier par" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="premium">Premium d'abord</option>
              <option value="rating">Mieux notés</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
              <option value="experience">Expérience</option>
            </Select>
            <div className="flex items-end lg:col-span-4">
              <Button variant="ghost" onClick={resetFilters} leftIcon={<X className="h-4 w-4" />}>
                Réinitialiser les filtres
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Active filter chips */}
      {(city || subject || level || quartier || maxPrice || search) && !loading && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className="text-sm text-ink-500 font-medium">Filtres actifs :</span>
          {search && <Chip label={`« ${search} »`} onRemove={() => setSearch('')} />}
          {city && <Chip label={city} onRemove={() => setCity('')} />}
          {subject && <Chip label={subject} onRemove={() => setSubject('')} />}
          {level && <Chip label={level} onRemove={() => setLevel('')} />}
          {quartier && <Chip label={quartier} onRemove={() => setQuartier('')} />}
          {maxPrice && <Chip label={`≤ ${formatFCFA(Number(maxPrice))}`} onRemove={() => setMaxPrice('')} />}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl animate-shimmer" />
          ))}
        </div>
      ) : teachers.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="Aucun répétiteur trouvé"
          description="Essayez d'élargir vos critères de recherche ou réinitialisez les filtres."
          action={<Button onClick={resetFilters} variant="outline">Réinitialiser les filtres</Button>}
        />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {pagedTeachers.map((t) => (
              <div key={t.user_id} className="relative">
                {t.subscription_active && (
                  <div className="absolute -top-2 -right-2 z-10 h-8 w-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-lg shadow-gold-500/40">
                    <Crown className="h-4 w-4 text-white" />
                  </div>
                )}
                <TeacherCard teacher={t} />
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Précédent
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`h-9 w-9 rounded-lg text-sm font-medium transition-colors ${
                    page === p
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-ink-200 text-ink-700 hover:bg-ink-50'
                  }`}
                >
                  {p}
                </button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                Suivant
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-50 text-brand-700 text-sm font-medium border border-brand-100">
      {label}
      <button onClick={onRemove} className="hover:text-brand-900 transition-colors">
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}
