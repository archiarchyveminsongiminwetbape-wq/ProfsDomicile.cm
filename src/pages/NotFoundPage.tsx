import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-20">
      <div className="text-center max-w-md">
        <div className="relative mb-8">
          <p className="text-[120px] font-extrabold font-display text-brand-200 leading-none">404</p>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-24 w-24 rounded-full bg-brand-50 flex items-center justify-center">
              <Search className="h-10 w-10 text-brand-400" />
            </div>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-ink-900 font-display mb-3">Page introuvable</h1>
        <p className="text-ink-600 mb-8">
          La page que vous recherchez n'existe pas ou a été déplacée.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/">
            <Button leftIcon={<Home className="h-4 w-4" />}>Retour à l'accueil</Button>
          </Link>
          <Link to="/search">
            <Button variant="outline" leftIcon={<Search className="h-4 w-4" />}>Trouver un prof</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
