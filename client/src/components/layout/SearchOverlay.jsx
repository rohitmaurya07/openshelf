import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api.js';
import { AppLogo } from '../common/AppLogo.jsx';

export function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/apps/search', { params: { q: query.trim(), limit: 7 } });
        setResults(data.items || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search applications"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-start justify-center pt-16 px-4"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center border-b border-hairline px-4">
          <Search className="w-5 h-5 text-muted shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps, tags, licenses, or use cases..."
            className="w-full px-3 py-4 bg-transparent text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 text-muted hover:text-[var(--text-primary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border-hairline)]">
          {loading && <div className="p-4 text-sm text-secondary">Searching catalog...</div>}

          {!loading && query.trim() && results.length === 0 && (
            <div className="p-6 text-center text-sm text-secondary">
              No direct matches for &ldquo;{query}&rdquo;. Press Enter to run a full catalog search.
            </div>
          )}

          {results.map((app) => (
            <Link
              key={app._id}
              to={`/app/${app.slug}`}
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <AppLogo name={app.name} logo={app.logo} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">{app.name}</span>
                  {app.isOpenSource && app.licenseVerified && (
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--oss-text)] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-secondary truncate">{app.tagline}</p>
              </div>
              <span className="font-mono-meta text-xs text-muted">{app.pricingModel}</span>
              <ArrowUpRight className="w-4 h-4 text-muted shrink-0" />
            </Link>
          ))}
        </div>

        <div className="px-4 py-2.5 bg-[var(--bg-subtle)] border-t border-hairline flex items-center justify-between text-xs text-muted">
          <span>Press Enter for full search results</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
