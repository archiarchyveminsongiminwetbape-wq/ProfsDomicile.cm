import { useState } from 'react';
import { ChevronDown, HelpCircle, MessageSquare, Phone, Search } from 'lucide-react';
import { CONTACT_PHONES, whatsappLink } from '../lib/constants';

const FAQS = [
  {
    q: "Comment trouver un répétiteur ?",
    a: "Rendez-vous sur la page « Trouver un prof », filtrer par ville, matière, niveau et budget. Vous pouvez ensuite consulter le profil du professeur, voir ses disponibilités et réserver une séance ou lui envoyer un message.",
  },
  {
    q: "Comment réserver une séance ?",
    a: "Sur le profil d'un professeur, sélectionnez une date dans le calendrier, choisissez un créneau disponible, puis remplissez le formulaire de réservation. Le professeur recevra une notification et pourra confirmer ou refuser la demande.",
  },
  {
    q: "Combien coûte un cours à domicile ?",
    a: "Le tarif est fixé par chaque professeur et est affiché sur son profil (en FCFA par heure). Vous pouvez filtrer les résultats de recherche par budget maximum.",
  },
  {
    q: "Comment devenir répétiteur ?",
    a: "Créez un compte avec le rôle « Parent / Répétiteur », puis complétez votre profil professionnel (matières, niveaux, diplômes, expérience, tarif). Votre profil sera examiné par notre équipe avant d'être publié.",
  },
  {
    q: "Qu'est-ce que l'abonnement premium ?",
    a: "L'abonnement premium (5 000 FCFA / 30 jours) met votre profil en avant dans les résultats de recherche et affiche un badge « Premium ». Il est facultatif mais recommandé pour recevoir plus de demandes.",
  },
  {
    q: "Comment fonctionne la messagerie ?",
    a: "Vous pouvez échanger des messages avec un professeur ou un parent directement depuis la plateforme. Les messages sont en temps réel. Cliquez sur « Envoyer un message » depuis le profil d'un professeur pour commencer une conversation.",
  },
  {
    q: "Puis-je annuler une réservation ?",
    a: "Oui. Depuis votre tableau de bord, onglet « Réservations », vous pouvez annuler une réservation en attente ou confirmée. Pensez à prévenir le professeur via la messagerie.",
  },
  {
    q: "Comment laisser un avis sur un professeur ?",
    a: "Après une séance confirmée, vous pouvez laisser un avis (note de 1 à 5 étoiles et commentaire) sur le profil du professeur. Un seul avis par professeur est autorisé.",
  },
  {
    q: "Mes informations sont-elles sécurisées ?",
    a: "Vos données sont stockées de manière sécurisée. Votre numéro de téléphone et votre email ne sont visibles que par les utilisateurs avec qui vous interagissez. Consultez notre politique de confidentialité pour plus de détails.",
  },
  {
    q: "Comment contacter le support ?",
    a: "Vous pouvez nous contacter via WhatsApp aux numéros affichés en bas de page, ou par email à contact@profsdomicile.cm. Nous répondons généralement sous 24h.",
  },
];

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? FAQS.filter((f) => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()))
    : FAQS;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="text-center mb-10">
        <div className="h-14 w-14 rounded-2xl bg-brand-100 flex items-center justify-center mx-auto mb-4">
          <HelpCircle className="h-7 w-7 text-brand-600" />
        </div>
        <h1 className="text-3xl font-extrabold text-ink-900 font-display mb-2">Questions fréquentes</h1>
        <p className="text-ink-600">Tout ce que vous devez savoir sur ProfsDomicile.cm</p>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une question…"
          className="w-full h-12 pl-12 pr-4 rounded-xl bg-white border border-ink-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-300 transition-all"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <HelpCircle className="h-10 w-10 text-ink-300 mx-auto mb-3" />
          <p className="text-ink-500">Aucune question ne correspond à votre recherche.</p>
        </div>
      ) : (
      <div className="space-y-3">
        {filtered.map((faq, i) => (
          <div
            key={i}
            className={`rounded-2xl border transition-all ${
              open === i ? 'bg-white border-brand-200 shadow-sm' : 'bg-white border-ink-100'
            }`}
          >
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="w-full flex items-center justify-between gap-4 p-5 text-left"
            >
              <span className="font-semibold text-ink-900">{faq.q}</span>
              <ChevronDown
                className={`h-5 w-5 text-ink-400 flex-shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`}
              />
            </button>
            {open === i && (
              <div className="px-5 pb-5 text-sm text-ink-600 leading-relaxed animate-fade-in">
                {faq.a}
              </div>
            )}
          </div>
        ))}
      </div>
      )}

      <div className="mt-10 p-6 rounded-2xl bg-brand-50 border border-brand-100 text-center">
        <h3 className="font-bold text-ink-900 font-display mb-2">Vous avez d'autres questions ?</h3>
        <p className="text-sm text-ink-600 mb-4">Notre équipe est disponible sur WhatsApp pour vous aider.</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {CONTACT_PHONES.map((p) => (
            <a
              key={p.number}
              href={whatsappLink(p.number, 'Bonjour, j\'ai une question sur ProfsDomicile.cm')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white font-medium text-sm hover:bg-brand-700 transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              {p.display}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
