import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Phone, MapPin } from 'lucide-react';
import { CONTACT_PHONES, whatsappLink } from '../lib/constants';

export function Footer() {
  return (
    <footer className="bg-ink-900 text-ink-300 mt-20">
      <div className="max-w-7xl mx-auto px-6 py-12 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-9 w-9 rounded-xl bg-brand-600 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div className="font-display font-extrabold text-lg text-white">
              Profs<span className="text-brand-400">Domicile</span>
              <span className="text-ink-500 font-medium text-sm">.cm</span>
            </div>
          </div>
          <p className="text-sm text-ink-400 max-w-md leading-relaxed">
            La plateforme camerounaise qui connecte les parents avec des répétiteurs qualifiés
            pour des cours à domicile, du primaire à l'université. Qualité, confiance et proximité.
          </p>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Navigation</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-white transition-colors">Accueil</Link></li>
            <li><Link to="/search" className="hover:text-white transition-colors">Trouver un prof</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white transition-colors">Comment ça marche</Link></li>
            <li><Link to="/faq" className="hover:text-white transition-colors">Questions fréquentes</Link></li>
            <li><Link to="/auth?mode=signup" className="hover:text-white transition-colors">Devenir répétiteur</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Contact</h4>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> contact@profsdomicile.cm</li>
            {CONTACT_PHONES.map((p) => (
              <li key={p.number}>
                <a
                  href={whatsappLink(p.number, 'Bonjour ProfsDomicile, j\'ai une question sur votre plateforme.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <Phone className="h-4 w-4" />
                  {p.display}
                </a>
              </li>
            ))}
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Douala, Cameroun</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-800">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-500">
          <p>© {new Date().getFullYear()} ProfsDomicile.cm — Tous droits réservés.</p>
          <div className="flex items-center gap-4">
            <Link to="/legal/terms" className="hover:text-white transition-colors">Conditions d'utilisation</Link>
            <Link to="/legal/privacy" className="hover:text-white transition-colors">Confidentialité</Link>
            <span>Conçu pour les familles camerounaises.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
