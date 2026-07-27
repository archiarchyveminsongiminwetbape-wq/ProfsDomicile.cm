import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin, Star, Clock, Award, BookOpen, GraduationCap, Phone, Mail,
  ChevronLeft, ChevronRight, Calendar, MessageSquare, Check, X, ArrowLeft, Heart,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { createNotification } from '../lib/notifications';
import { isFavorite, toggleFavorite as toggleFav } from '../lib/favorites';
import { Avatar, Badge } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, EmptyState, Spinner } from '../components/ui/Misc';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea, Select } from '../components/ui/Input';
import { TeacherCard } from './HomePage';
import {
  DAYS, DAYS_SHORT, LEVELS, formatFCFA, formatDateLong, ratingStars,
} from '../lib/constants';
import type {
  TeacherWithProfile, AvailabilitySlot, Booking, Review,
} from '../lib/types';

export function TeacherProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session: profile } = useAuth();

  const [teacher, setTeacher] = useState<TeacherWithProfile | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [bookingSlot, setBookingSlot] = useState<{ slot: AvailabilitySlot; time: string } | null>(null);
  const [bookingMsg, setBookingMsg] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentLevel, setStudentLevel] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [hasConfirmedBooking, setHasConfirmedBooking] = useState(false);
  const [favActive, setFavActive] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [duration, setDuration] = useState(1);
  const [related, setRelated] = useState<TeacherWithProfile[]>([]);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const { data } = await supabase
        .from('teacher_profiles')
        .select(`*, profiles!inner(id, email, full_name, phone, city, avatar_url)`)
        .eq('user_id', id)
        .maybeSingle();
      const teacherData = data as unknown as TeacherWithProfile;
      setTeacher(teacherData);

      const { data: avail } = await supabase
        .from('teacher_availability')
        .select('*')
        .eq('teacher_id', id);
      setAvailability((avail as AvailabilitySlot[]) ?? []);

      const { data: revs } = await supabase
        .from('reviews')
        .select('*, parent:profiles!reviews_parent_id_fkey(id, full_name, avatar_url)')
        .eq('teacher_id', id)
        .order('created_at', { ascending: false });
      setReviews((revs as Review[]) ?? []);

      // Check if current parent has a confirmed booking and/or already reviewed
      if (profile?.role === 'parent') {
        const { data: myBooking } = await supabase
          .from('bookings')
          .select('id, status')
          .eq('teacher_id', id)
          .eq('parent_id', profile.user_id)
          .eq('status', 'confirmee')
          .maybeSingle();
        setHasConfirmedBooking(!!myBooking);

        const { data: myReview } = await supabase
          .from('reviews')
          .select('id')
          .eq('teacher_id', id)
          .eq('parent_id', profile.user_id)
          .maybeSingle();
        setHasReviewed(!!myReview);

        const fav = await isFavorite(profile.user_id, id);
        setFavActive(fav);
      }

      setLoading(false);

      // Fetch related teachers (same city or shared subject, excluding current)
      if (teacherData) {
        const { data: relData } = await supabase
          .from('teacher_profiles')
          .select(`*, profiles!inner(id, email, full_name, phone, city, avatar_url)`)
          .eq('status', 'approved')
          .neq('user_id', id!)
          .limit(3);
        const rel = (relData as unknown as TeacherWithProfile[]) ?? [];
        const shared = rel.filter(
          (t) =>
            t.city === teacherData.city ||
            t.subjects.some((s) => teacherData.subjects.includes(s))
        );
        setRelated(shared.length >= 3 ? shared.slice(0, 3) : [...shared, ...rel.filter((t) => !shared.includes(t))].slice(0, 3));
      }
    })();
  }, [id]);

  // Build calendar days
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startWeekday = firstDay.getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startWeekday; i++) days.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) days.push(new Date(year, month, d));
    return days;
  }, [currentMonth]);

  // Available slots for a given date
  function slotsForDate(date: Date): AvailabilitySlot[] {
    const dow = date.getDay();
    const isoDate = date.toISOString().slice(0, 10);
    return availability.filter((s) => {
      if (s.is_recurring) return s.day_of_week === dow;
      return s.specific_date === isoDate;
    });
  }

  function hasAvailability(date: Date): boolean {
    return slotsForDate(date).length > 0;
  }

  function isPast(date: Date): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  }

  async function handleBooking() {
    if (!profile) { navigate('/auth?mode=signin'); return; }
    if (profile?.role !== 'parent') { setBookingError('Seuls les parents peuvent réserver un cours.'); return; }
    if (!bookingSlot || !selectedDate) return;
    setBookingLoading(true);
    setBookingError(null);

    const dateStr = selectedDate.toISOString().slice(0, 10);
    const { error } = await supabase.from('bookings').insert({
      teacher_id: id,
      parent_id: profile.user_id,
      session_date: dateStr,
      session_time: bookingSlot.time,
      duration_hours: duration,
      student_name: studentName || null,
      student_level: studentLevel || null,
      message: bookingMsg || null,
      status: 'en_attente',
    });

    setBookingLoading(false);
    if (error) {
      setBookingError(error.code === '23505'
        ? 'Ce créneau est déjà réservé. Choisissez un autre horaire.'
        : 'Une erreur est survenue. Réessayez.');
      return;
    }
    // Notify the teacher
    await createNotification(
      id!,
      'booking_new',
      'Nouvelle demande de réservation',
      `${profile.full_name} a réservé le ${formatDateLong(selectedDate!)} à ${bookingSlot.time}`,
      '/dashboard?tab=bookings',
    );
    setBookingSuccess(true);
  }

  function closeBooking() {
    setBookingSlot(null);
    setBookingMsg('');
    setStudentName('');
    setStudentLevel('');
    setBookingError(null);
    setBookingSuccess(false);
  }

  async function submitReview() {
    if (!profile) { navigate('/auth?mode=signin'); return; }
    if (profile?.role !== 'parent') { setReviewError('Seuls les parents peuvent laisser un avis.'); return; }
    setReviewLoading(true);
    setReviewError(null);
    const { error } = await supabase.from('reviews').insert({
      teacher_id: id,
      parent_id: profile.user_id,
      rating: reviewRating,
      comment: reviewComment.trim() || null,
    });
    setReviewLoading(false);
    if (error) {
      setReviewError(error.code === '23505' ? 'Vous avez déjà laissé un avis pour ce répétiteur.' : 'Une erreur est survenue.');
      return;
    }
    // Reload reviews
    const { data: revs } = await supabase
      .from('reviews')
      .select('*, parent:profiles!reviews_parent_id_fkey(id, full_name, avatar_url)')
      .eq('teacher_id', id)
      .order('created_at', { ascending: false });
    setReviews((revs as Review[]) ?? []);
    setHasReviewed(true);
    setReviewOpen(false);
    setReviewComment('');
    setReviewRating(5);
    // Notify the teacher
    await createNotification(
      id!,
      'review',
      'Nouvel avis reçu',
      `${profile.full_name} vous a attribué ${reviewRating} étoile${reviewRating > 1 ? 's' : ''}`,
      `/teacher/${profile.user_id}`,
    );
  }

  async function handleToggleFav() {
    if (!profile) { navigate('/auth?mode=signin'); return; }
    if (profile.role !== 'parent') return;
    setFavLoading(true);
    const active = await toggleFav(profile.user_id, id!);
    setFavActive(active);
    setFavLoading(false);
  }

  function startConversation() {
    if (!profile) { navigate('/auth?mode=signin'); return; }
    if (profile?.role !== 'parent') return;
    navigate(`/messages?teacher=${id}`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  if (!teacher || teacher.status !== 'approved') {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <EmptyState
          icon={<GraduationCap className="h-7 w-7" />}
          title="Profil introuvable"
          description="Ce répétiteur n'existe pas ou n'a pas encore été validé par l'administration."
          action={<Button onClick={() => navigate('/search')}>Retour à la recherche</Button>}
        />
      </div>
    );
  }

  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      <Link to="/search" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft className="h-4 w-4" /> Retour aux résultats
      </Link>

      {/* Header card */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-brand-600 to-emerald-600" />
        <div className="px-6 sm:px-8 pb-6 -mt-12">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <Avatar
              name={teacher.profiles.full_name}
              url={teacher.photo_url ?? teacher.profiles.avatar_url}
              size="xl"
              className="ring-4 ring-white"
            />
            <div className="flex-1 sm:pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-extrabold text-ink-900 font-display">{teacher.profiles.full_name}</h1>
                {teacher.subscription_active && <Badge color="gold"><Star className="h-3 w-3" /> Premium</Badge>}
                <Badge color="green"><Check className="h-3 w-3" /> Vérifié</Badge>
              </div>
              <div className="mt-1.5 flex items-center flex-wrap gap-x-4 gap-y-1 text-sm text-ink-600">
                <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {teacher.city ?? teacher.profiles.city}{teacher.quartier ? ` · ${teacher.quartier}` : ''}</span>
                {reviews.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-gold-500 fill-gold-500" />
                    {avgRating.toFixed(1)} ({reviews.length} avis)
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:items-end gap-1 sm:pb-2">
              <div className="flex items-center gap-2">
                {profile?.role === 'parent' && (
                  <button
                    onClick={handleToggleFav}
                    disabled={favLoading}
                    className="h-10 w-10 rounded-xl border border-ink-200 flex items-center justify-center hover:bg-ink-50 transition-colors"
                    title={favActive ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                  >
                    <Heart className={`h-5 w-5 ${favActive ? 'fill-red-500 text-red-500' : 'text-ink-400'}`} />
                  </button>
                )}
              </div>
              <p className="text-2xl font-extrabold text-brand-700 font-display">{formatFCFA(teacher.tarif_fcfa)}</p>
              <p className="text-xs text-ink-500">par heure</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* Left: details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-bold text-ink-900 font-display mb-3">À propos</h2>
            <p className="text-ink-700 leading-relaxed whitespace-pre-wrap">
              {teacher.bio ?? 'Ce répétiteur n\'a pas encore ajouté de description.'}
            </p>
            <div className="mt-6 grid sm:grid-cols-2 gap-4">
              <InfoRow icon={<BookOpen className="h-4 w-4" />} label="Matières" value={teacher.subjects.join(', ') || '—'} />
              <InfoRow icon={<GraduationCap className="h-4 w-4" />} label="Niveaux" value={teacher.levels.join(', ') || '—'} />
              <InfoRow icon={<Award className="h-4 w-4" />} label="Diplômes" value={teacher.diplomas ?? '—'} />
              <InfoRow icon={<Clock className="h-4 w-4" />} label="Expérience" value={`${teacher.experience_years} an${teacher.experience_years > 1 ? 's' : ''}`} />
            </div>
          </Card>

          {/* Calendar */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-ink-900 font-display flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-brand-600" /> Calendrier de disponibilité
                </h2>
                <p className="text-sm text-ink-500 mt-0.5">Sélectionnez une date pour voir les créneaux.</p>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-ink-600 hover:bg-ink-100"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <p className="font-semibold text-ink-900 capitalize">
                {currentMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
              </p>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-ink-600 hover:bg-ink-100"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 mb-2">
              {DAYS_SHORT.map((d) => (
                <div key={d} className="text-center text-xs font-semibold text-ink-500 py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((date, i) => {
                if (!date) return <div key={i} />;
                const past = isPast(date);
                const has = hasAvailability(date);
                const isSel = selectedDate && date.toDateString() === selectedDate.toDateString();
                return (
                  <button
                    key={i}
                    disabled={past}
                    onClick={() => setSelectedDate(date)}
                    className={`aspect-square rounded-lg text-sm font-medium transition-all relative
                      ${isSel ? 'bg-brand-600 text-white shadow-sm' : ''}
                      ${!isSel && has && !past ? 'bg-brand-50 text-brand-700 hover:bg-brand-100' : ''}
                      ${!isSel && !has && !past ? 'text-ink-400 hover:bg-ink-50' : ''}
                      ${past ? 'text-ink-300 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {date.getDate()}
                    {has && !past && !isSel && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-brand-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Reviews */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-ink-900 font-display">Avis ({reviews.length})</h2>
              {profile?.role === 'parent' && hasConfirmedBooking && !hasReviewed && (
                <Button size="sm" variant="outline" leftIcon={<Star className="h-4 w-4" />} onClick={() => setReviewOpen(true)}>
                  Laisser un avis
                </Button>
              )}
              {profile?.role === 'parent' && hasReviewed && (
                <Badge color="green"><Check className="h-3 w-3" /> Avis déposé</Badge>
              )}
            </div>
            {reviews.length === 0 ? (
              <p className="text-sm text-ink-500">Aucun avis pour le moment. Soyez le premier à laisser un avis après un cours.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="flex gap-3 pb-4 border-b border-ink-100 last:border-0 last:pb-0">
                    <Avatar name={r.parent?.full_name} url={r.parent?.avatar_url} size="md" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-ink-900 text-sm">{r.parent?.full_name ?? 'Parent'}</p>
                        <span className="text-gold-500 text-sm">{ratingStars(r.rating)}</span>
                      </div>
                      {r.comment && <p className="mt-1 text-sm text-ink-700">{r.comment}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: sidebar */}
        <div className="space-y-4">
          <Card className="p-5 sticky top-20">
            <h3 className="font-bold text-ink-900 font-display mb-3">Réserver un cours</h3>
            {selectedDate ? (
              <div>
                <p className="text-sm text-ink-600 mb-3 capitalize">{formatDateLong(selectedDate)}</p>
                {slotsForDate(selectedDate).length === 0 ? (
                  <p className="text-sm text-ink-500">Aucun créneau disponible ce jour. Choisissez une date surlignée en vert.</p>
                ) : (
                  <div className="space-y-2">
                    {slotsForDate(selectedDate).map((slot) => (
                      <div key={slot.id} className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:border-brand-300 hover:bg-brand-50/50 transition-colors">
                        <div>
                          <p className="font-semibold text-ink-900 text-sm">{slot.start_time} – {slot.end_time}</p>
                          <p className="text-xs text-ink-500">{slot.is_recurring ? 'Récurent' : 'Ponctuel'}</p>
                        </div>
                        <Button size="sm" onClick={() => setBookingSlot({ slot, time: slot.start_time })}>
                          Réserver
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-ink-500">Sélectionnez d'abord une date dans le calendrier pour voir les créneaux disponibles.</p>
            )}

            <div className="mt-5 pt-5 border-t border-ink-100 space-y-2">
              <Button variant="outline" fullWidth leftIcon={<MessageSquare className="h-4 w-4" />} onClick={startConversation}>
                Envoyer un message
              </Button>
              {teacher.profiles.phone && (
                <a href={`tel:${teacher.profiles.phone}`}>
                  <Button variant="ghost" fullWidth leftIcon={<Phone className="h-4 w-4" />}>
                    {teacher.profiles.phone}
                  </Button>
                </a>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Booking modal */}
      <Modal
        open={!!bookingSlot}
        onClose={closeBooking}
        title={bookingSuccess ? undefined : 'Confirmer la réservation'}
        size="md"
        footer={!bookingSuccess && bookingSlot ? (
          <>
            <Button variant="ghost" onClick={closeBooking}>Annuler</Button>
            <Button onClick={handleBooking} loading={bookingLoading}>Confirmer</Button>
          </>
        ) : undefined}
      >
        {bookingSuccess ? (
          <div className="text-center py-6">
            <div className="h-16 w-16 rounded-full bg-brand-100 flex items-center justify-center mx-auto mb-4">
              <Check className="h-8 w-8 text-brand-600" />
            </div>
            <h3 className="text-xl font-bold text-ink-900 font-display">Réservation envoyée !</h3>
            <p className="mt-2 text-ink-600">
              Votre demande a été transmise à {teacher.profiles.full_name}. Vous recevrez une confirmation dès qu'il aura accepté.
            </p>
            <Button className="mt-6" onClick={closeBooking}>Fermer</Button>
          </div>
        ) : bookingSlot ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-brand-50 p-4">
              <p className="font-semibold text-ink-900">{teacher.profiles.full_name}</p>
              <p className="text-sm text-ink-600 mt-0.5 capitalize">{formatDateLong(selectedDate!)} · {bookingSlot.slot.start_time} – {bookingSlot.slot.end_time}</p>
              <p className="text-sm font-bold text-brand-700 mt-1">{formatFCFA(teacher.tarif_fcfa)} / heure</p>
            </div>
            <Input
              label="Nom de l'élève (optionnel)"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Ex : Marie Fotso"
            />
            <Select label="Durée du cours" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value))}>
              <option value="1">1 heure — {formatFCFA(teacher.tarif_fcfa)}</option>
              <option value="1.5">1h30 — {formatFCFA(Math.round(teacher.tarif_fcfa * 1.5))}</option>
              <option value="2">2 heures — {formatFCFA(teacher.tarif_fcfa * 2)}</option>
            </Select>
            <div className="rounded-xl bg-brand-50 p-3 flex items-center justify-between">
              <span className="text-sm font-medium text-ink-700">Total estimé</span>
              <span className="text-lg font-extrabold text-brand-700">{formatFCFA(Math.round(teacher.tarif_fcfa * duration))}</span>
            </div>
            <Select label="Niveau de l'élève (optionnel)" value={studentLevel} onChange={(e) => setStudentLevel(e.target.value)}>
              <option value="">Sélectionner</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </Select>
            <Textarea
              label="Message au répétiteur (optionnel)"
              value={bookingMsg}
              onChange={(e) => setBookingMsg(e.target.value)}
              placeholder="Précisez vos besoins, objectifs, chapitres à travailler…"
            />
            {bookingError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium flex items-center gap-2">
                <X className="h-4 w-4" /> {bookingError}
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* Review modal */}
      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Laisser un avis"
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewOpen(false)}>Annuler</Button>
            <Button onClick={submitReview} loading={reviewLoading}>Publier</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-ink-700 mb-2">Votre note</p>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className={`h-11 w-11 rounded-xl flex items-center justify-center transition-all ${
                    n <= reviewRating ? 'bg-gold-100 text-gold-500' : 'bg-ink-100 text-ink-300 hover:bg-ink-200'
                  }`}
                >
                  <Star className={`h-6 w-6 ${n <= reviewRating ? 'fill-gold-500' : ''}`} />
                </button>
              ))}
            </div>
          </div>
          <Textarea
            label="Commentaire (optionnel)"
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Partagez votre expérience avec ce répétiteur…"
          />
          {reviewError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium flex items-center gap-2">
              <X className="h-4 w-4" /> {reviewError}
            </div>
          )}
        </div>
      </Modal>

      {/* RELATED TEACHERS */}
      {related.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <h2 className="text-2xl font-extrabold text-ink-900 font-display mb-6">Autres répétiteurs qui pourraient vous intéresser</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((t) => (
              <TeacherCard key={t.user_id} teacher={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <div className="h-9 w-9 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-ink-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm text-ink-800 font-medium mt-0.5">{value}</p>
      </div>
    </div>
  );
}
