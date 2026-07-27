export const SUBJECTS = [
  'Mathématiques',
  'Physique',
  'Chimie',
  'Sciences Naturelles',
  'Français',
  'Anglais',
  'Histoire',
  'Géographie',
  'Philosophie',
  'Économie',
  'Comptabilité',
  'Informatique',
  'SVT',
  'ESP',
  'Allemand',
  'Espagnol',
  'Arabe',
  'Éducation Physique',
] as const;

export const LEVELS = [
  'Maternelle',
  'Primaire (CP-CE1-CE2)',
  'CM1-CM2',
  '6ème',
  '5ème',
  '4ème',
  '3ème (BEPC)',
  '2nde',
  '1ère D',
  '1ère C',
  '1ère TI',
  'Terminale D',
  'Terminale C',
  'Terminale TI',
  'BTS',
  'Université',
  'Concours',
] as const;

export const CITIES = [
  'Douala',
  'Yaoundé',
  'Bafoussam',
  'Bamenda',
  'Garoua',
  'Maroua',
  'Ngaoundéré',
  'Buea',
  'Limbe',
  'Kribi',
  'Edea',
  'Dschang',
  'Mbouda',
  'Bertoua',
  'Kumba',
] as const;

export const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const;
export const DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;

export const SUBSCRIPTION_PRICE_FCFA = 5000;
export const SUBSCRIPTION_DURATION_DAYS = 30;

export const CONTACT_PHONES = [
  { number: '+237657029080', display: '+237 657 029 080' },
  { number: '+237620972579', display: '+237 620 972 579' },
];

export function whatsappLink(phone: string, message?: string): string {
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${phone.replace('+', '')}${text}`;
}

export function formatFCFA(n: number): string {
  return new Intl.NumberFormat('fr-FR').format(n) + ' FCFA';
}

export function formatDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateLong(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = (now.getTime() - d.getTime()) / 1000;
  if (diff < 60) return 'à l\'instant';
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 604800) return `il y a ${Math.floor(diff / 86400)} j`;
  return formatDate(iso);
}

export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');
}

export function avatarColor(seed: string): string {
  const colors = [
    'bg-brand-600', 'bg-emerald-600', 'bg-teal-600', 'bg-cyan-600',
    'bg-sky-600', 'bg-indigo-600', 'bg-violet-600', 'bg-rose-600',
    'bg-orange-600', 'bg-amber-600',
  ];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return colors[h % colors.length];
}

export function ratingStars(rating: number): string {
  return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
}
