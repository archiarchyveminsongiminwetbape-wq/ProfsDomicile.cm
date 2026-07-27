import { Link } from 'react-router-dom';
import { Shield, FileText, Lock, Eye, UserCheck, AlertTriangle } from 'lucide-react';

export function LegalPage({ type }: { type: 'terms' | 'privacy' }) {
  const isTerms = type === 'terms';

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="mb-8">
        <div className="h-14 w-14 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
          {isTerms ? <FileText className="h-7 w-7 text-brand-600" /> : <Shield className="h-7 w-7 text-brand-600" />}
        </div>
        <h1 className="text-3xl font-extrabold text-ink-900 font-display mb-2">
          {isTerms ? "Conditions générales d'utilisation" : 'Politique de confidentialité'}
        </h1>
        <p className="text-sm text-ink-500">Dernière mise à jour : juillet 2026</p>
      </div>

      {isTerms ? (
        <div className="space-y-6 text-sm text-ink-700 leading-relaxed">
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">1. Objet</h2>
            <p>
              ProfsDomicile.cm est une plateforme de mise en relation entre des parents ou élèves
              et des répétiteurs proposant des cours à domicile au Cameroun. En utilisant la plateforme,
              vous acceptez les présentes conditions générales d'utilisation.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">2. Inscription et compte</h2>
            <p>
              L'inscription est gratuite. Vous devez fournir des informations exactes et complètes.
              Vous êtes responsable de la confidentialité de votre mot de passe et de toutes les activités
              effectuées depuis votre compte.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">3. Rôle des utilisateurs</h2>
            <p>
              <strong>Parents/élèves :</strong> ils peuvent rechercher des professeurs, réserver des séances,
              échanger des messages et laisser des avis.<br />
              <strong>Répétiteurs :</strong> ils créent un profil professionnel, gèrent leurs disponibilités,
              acceptent ou refusent les réservations. L'abonnement premium est facultatif.<br />
              <strong>Administrateurs :</strong> ils valident les profils de professeurs et modèrent la plateforme.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">4. Réservations et paiement</h2>
            <p>
              La plateforme facilite la mise en contact. Les modalités de paiement des cours sont convenues
              directement entre le professeur et le parent. L'abonnement premium est payable via les moyens
              proposés sur la plateforme.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">5. Responsabilité</h2>
            <p>
              ProfsDomicile.cm n'est pas partie au contrat de prestation entre le professeur et le parent.
              La plateforme ne peut être tenue responsable de la qualité des cours dispensés ou de litiges
              entre utilisateurs.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">6. Contenu illicite</h2>
            <p>
              Tout contenu contraire aux lois camerounaises, diffamatoire, ou portant atteinte à la dignité
              humaine est interdit. Les contrevenants peuvent voir leur compte suspendu sans préavis.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-ink-900 text-base mb-2">7. Contact</h2>
            <p>
              Pour toute question relative aux CGU, contactez-nous à contact@profsdomicile.cm ou via WhatsApp.
            </p>
          </section>
        </div>
      ) : (
        <div className="space-y-6 text-sm text-ink-700 leading-relaxed">
          <section>
            <h2 className="flex items-center gap-2 font-bold text-ink-900 text-base mb-2"><Eye className="h-5 w-5 text-brand-600" /> 1. Données collectées</h2>
            <p>
              Nous collectons les informations suivantes lors de l'inscription : nom, email, numéro de téléphone,
              ville. Pour les professeurs : matières, niveaux, diplômes, expérience, tarif, photo de profil.
            </p>
          </section>
          <section>
            <h2 className="flex items-center gap-2 font-bold text-ink-900 text-base mb-2"><Lock className="h-5 w-5 text-brand-600" /> 2. Stockage et sécurité</h2>
            <p>
              Vos données sont stockées sur des serveurs sécurisés. Les mots de passe sont chiffrés (bcrypt).
              Nous ne vendons ni ne louons vos données personnelles à des tiers.
            </p>
          </section>
          <section>
            <h2 className="flex items-center gap-2 font-bold text-ink-900 text-base mb-2"><UserCheck className="h-5 w-5 text-brand-600" /> 3. Visibilité des informations</h2>
            <p>
              Votre nom, photo, ville et profil professionnel (pour les professeurs) sont visibles publiquement.
              Votre email et numéro de téléphone ne sont visibles que par les utilisateurs avec qui vous interagissez
              (réservation ou conversation).
            </p>
          </section>
          <section>
            <h2 className="flex items-center gap-2 font-bold text-ink-900 text-base mb-2"><AlertTriangle className="h-5 w-5 text-brand-600" /> 4. Suppression du compte</h2>
            <p>
              Vous pouvez demander la suppression de votre compte à tout moment en contactant le support.
              Vos données seront supprimées dans un délai de 30 jours.
            </p>
          </section>
          <section>
            <h2 className="flex items-center gap-2 font-bold text-ink-900 text-base mb-2"><Shield className="h-5 w-5 text-brand-600" /> 5. Droits RGPD</h2>
            <p>
              Vous disposez d'un droit d'accès, de rectification et de suppression de vos données personnelles.
              Exercez ces droits en contactant contact@profsdomicile.cm.
            </p>
          </section>
        </div>
      )}

      <div className="mt-10 pt-6 border-t border-ink-100">
        <Link to="/" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
          ← Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}
