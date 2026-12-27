import { Link } from 'react-router-dom';
import { GitCompare, X } from 'lucide-react';
import { Header } from './Header.jsx';
import { Footer } from './Footer.jsx';
import { useCompare } from '../../context/CompareContext.jsx';

export function MainLayout({ children }) {
  const { slugs, clearCompare } = useCompare();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">{children}</main>

      {slugs.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 surface-card shadow-xl px-4 py-2.5 flex items-center gap-4">
          <span className="text-xs font-medium">
            {slugs.length} {slugs.length === 1 ? 'app' : 'apps'} selected to compare
          </span>
          <Link
            to={`/compare?slugs=${slugs.join(',')}`}
            className="ui-btn inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare
          </Link>
          <button
            onClick={clearCompare}
            aria-label="Clear comparison"
            className="text-muted hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Footer />
    </div>
  );
}
