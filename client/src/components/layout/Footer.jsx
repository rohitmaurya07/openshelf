import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand.js';

export function Footer() {
  return (
    <footer className="border-t border-hairline bg-[var(--bg-surface)] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 rounded-lg bg-[var(--text-primary)] text-[var(--bg-canvas)] flex items-center justify-center font-editorial font-bold text-sm">
              O
            </span>
            <span className="font-editorial text-lg font-semibold">{BRAND.name}</span>
          </div>
          <p className="text-sm text-secondary max-w-md leading-relaxed">
            {BRAND.description} Built on editorial judgment, verified open-source licenses, and genuine software craft.
          </p>
        </div>

        <div>
          <h4 className="font-mono-meta text-xs uppercase tracking-wider text-muted mb-3">Explore</h4>
          <ul className="space-y-2 text-sm text-secondary">
            <li><Link to="/discover" className="hover:text-[var(--text-primary)]">Discover All</Link></li>
            <li><Link to="/open-source" className="hover:text-[var(--text-primary)]">Open Source</Link></li>
            <li><Link to="/hidden-gems" className="hover:text-[var(--text-primary)]">Hidden Gems</Link></li>
            <li><Link to="/collections" className="hover:text-[var(--text-primary)]">Curated Collections</Link></li>
            <li><Link to="/compare" className="hover:text-[var(--text-primary)]">Compare Software</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-mono-meta text-xs uppercase tracking-wider text-muted mb-3">Editorial</h4>
          <ul className="space-y-2 text-sm text-secondary">
            <li><Link to="/submit" className="hover:text-[var(--text-primary)]">Submit an App</Link></li>
            <li><Link to="/about" className="hover:text-[var(--text-primary)]">About &amp; Guidelines</Link></li>
            <li><Link to="/privacy" className="hover:text-[var(--text-primary)]">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[var(--text-primary)]">Terms of Use</Link></li>
            <li><a href={`mailto:${BRAND.email}`} className="hover:text-[var(--text-primary)]">Contact</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <span>&copy; {new Date().getFullYear()} {BRAND.name}. Quality over quantity.</span>
          <span className="font-mono-meta">Open-source licenses verified via GitHub API</span>
        </div>
      </div>
    </footer>
  );
}
