import { Link } from 'react-router-dom';
import { Search, CalendarCheck, MessageSquare, Star, ShieldCheck, Crown, GraduationCap, BookOpen, Heart, ArrowRight, Check } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Misc';
import { Badge } from '../components/ui/Avatar';

export function HowItWorksPage() {
  return (
    <div>
      <section className="bg-gradient-to-br from-brand-700 to-emerald-700 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center text-white">
          <Badge color="gold">Guide</Badge>
          <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold font-display">Comment ça marche</h1>
          <p className="mt-4 text-brand-50/90 text-lg">ProfsDomicile.cm simplifie la mise en relation entre familles et répétiteurs vérifiés au Cameroun.</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-16 space-y-16">
        {/* For parents */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center"><Heart className="h-6 w-6" /></div>
            <div>
              <h2 className="text-2xl font-extrabold text-ink-900 font-display">Pour les parents</h2>
              <p className="text-ink-600">Trouvez le bon prof pour votre enfant en 3 étapes.</p>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { icon: <Search className="h-6 w-6" />, title: 'Recherchez', text: 'Filtrez par ville, matière, niveau et budget. Comparez les profils et les avis.' },
              { icon: <CalendarCheck className="h-6 w-6" />, title: 'Réservez', text: 'Consultez le calendrier interactif du prof, choisissez un créneau et réservez en ligne.' },
              { icon: <MessageSquare className="h-6 w-6" />, title: 'Échangez', text: 'Discutez avec le prof via la messagerie, laissez un avis après le cours.' },
            ].map((s, i) => (
              <Card key={i} className="p-6">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center mb-4">{s.icon}</div>
                <h3 className="font-bold text-ink-900 font-display">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-600 leading-relaxed">{s.text}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* For teachers */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-2xl bg-gold-100 text-gold-600 flex items-center justify-center"><GraduationCap className="h-6 w-6" /></div>
            <div>
              <h2 className="text-2xl font-extrabold text-ink-900 font-display">Pour les répétiteurs</h2>
              <p className="text-ink-600">Inscrivez-vous, soyez approuvé et trouvez des élèves.</p>
            </div>
          </div>
          <div className="grid md:grid-cols-4 gap-5">
            {[
              { icon: <BookOpen className="h-6 w-6" />, title: '1. Inscrivez-vous', text: 'Créez un compte répétiteur et complétez votre profil (matières, niveaux, tarif).' },
              { icon: <Crown className="h-6 w-6" />, title: '2. Abonnez-vous', text: 'Souscrivez à l\'abonnement premium (5 000 FCFA / mois) pour être visible.' },
              { icon: <ShieldCheck className="h-6 w-6" />, title: '3. Soyez approuvé', text: 'L\'admin valide votre profil sous 24h. Vous apparaissez alors dans les recherches.' },
              { icon: <CalendarCheck className="h-6 w-6" />, title: '4. Recevez des demandes', text: 'Les parents réservent via votre calendrier. Acceptez ou refusez les demandes.' },
            ].map((s, i) => (
              <Card key={i} className="p-6">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 text-white flex items-center justify-center mb-4">{s.icon}</div>
                <h3 className="font-bold text-ink-900 font-display text-sm">{s.title}</h3>
                <p className="mt-2 text-xs text-ink-600 leading-relaxed">{s.text}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Premium benefits */}
        <Card className="p-8 bg-gradient-to-br from-ink-900 to-ink-800 text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center"><Crown className="h-6 w-6" /></div>
            <div>
              <h2 className="text-2xl font-extrabold font-display">Abonnement Premium</h2>
              <p className="text-ink-300">5 000 FCFA / mois — Débloquez tout le potentiel de ProfsDomicile.cm</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              'Apparition en tête des résultats',
              'Badge Premium doré',
              'Calendrier illimité',
              'Messagerie prioritaire',
              'Statistiques de visites',
              'Support dédié',
            ].map((b, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <div className="h-6 w-6 rounded-full bg-brand-500/20 text-brand-300 flex items-center justify-center"><Check className="h-4 w-4" /></div>
                {b}
              </div>
            ))}
          </div>
        </Card>

        {/* CTA */}
        <div className="text-center py-8">
          <h2 className="text-3xl font-extrabold text-ink-900 font-display">Prêt à commencer ?</h2>
          <p className="mt-2 text-ink-600">Rejoignez la communauté ProfsDomicile.cm dès aujourd'hui.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/search"><Button size="lg" leftIcon={<Search className="h-5 w-5" />}>Trouver un prof</Button></Link>
            <Link to="/auth?mode=signup&role=teacher"><Button size="lg" variant="gold" leftIcon={<GraduationCap className="h-5 w-5" />}>Devenir répétiteur</Button></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
