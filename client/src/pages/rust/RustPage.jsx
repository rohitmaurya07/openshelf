import { useEffect, useState, useMemo } from 'react';
import { Flame, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

const PLATFORMS = ['Windows', 'macOS', 'Linux', 'Web', 'Android', 'iOS', 'CLI', 'Docker', 'Self-Hosted'];
const PRICING = ['Free', 'Freemium', 'Paid', 'Free Trial', 'Donation Supported'];

export function RustPage() {
  useDocumentTitle(
    'Built with Rust',
    'Discover fast, efficient, and thoughtfully crafted software powered by Rust.'
  );

  const [apps, setApps] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [appType, setAppType] = useState('');
  const [category, setCategory] = useState('');
  const [platform, setPlatform] = useState('');
  const [license, setLicense] = useState('');
  const [pricing, setPricing] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/apps', { params: { usesRust: 'true', limit: 100, sort: 'popular' } }),
      api.get('/categories'),
    ])
      .then(([appsRes, catRes]) => {
        setApps(appsRes.data.items || []);
        setCategories(catRes.data.items || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const hasFilters = Boolean(appType || category || platform || license || pricing);

  const filteredApps = useMemo(() => {
    return apps.filter((a) => {
      if (appType && !(a.applicationTypes || []).includes(appType)) return false;
      if (category && !(a.categoryIds || []).some((c) => c.slug === category)) return false;
      if (platform && !(a.platforms || []).includes(platform)) return false;
      if (license && (a.license || '').toLowerCase() !== license.toLowerCase()) return false;
      if (pricing && a.pricingModel !== pricing) return false;
      return true;
    });
  }, [apps, appType, category, platform, license, pricing]);

  const clearFilters = () => {
    setAppType('');
    setCategory('');
    setPlatform('');
    setLicense('');
    setPricing('');
  };

  const primaryRust = apps.filter((a) => a.techStack?.isPrimaryRust);
  const featuredRust = primaryRust.filter((a) => a.featured || a.editorPick);
  const desktopRust = primaryRust.filter((a) =>
    (a.applicationTypes || []).includes('Desktop Application') ||
    (a.platforms || []).some((p) => ['Windows', 'macOS', 'Linux'].includes(p))
  );
  const devToolsRust = primaryRust.filter((a) =>
    (a.categoryIds || []).some((c) => c.slug === 'developer-tools')
  );
  const cliRust = primaryRust.filter(
    (a) => (a.applicationTypes || []).includes('CLI Tool') || (a.platforms || []).includes('CLI')
  );
  const productivityRust = primaryRust.filter((a) =>
    (a.categoryIds || []).some((c) => ['productivity', 'writing', 'utilities'].includes(c.slug))
  );
  const recentRust = [...apps].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const availableLicenses = Array.from(
    new Set(apps.map((a) => a.license).filter(Boolean))
  ).sort();

  const renderSection = (title, subtitle, items) => {
    if (!items.length) return null;
    return (
      <section className="py-10 border-t border-hairline first:border-t-0">
        <div className="mb-6">
          <h2 className="font-editorial text-2xl font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-secondary mt-1">{subtitle}</p>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.slice(0, 6).map((app) => (
            <AppCard key={app._id} app={app} />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div>
      {/* Editorial Rust Hero */}
      <section className="-mt-[76px] border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-14 md:pt-32 md:pb-20">
          <div className="max-w-3xl">
            <span className="font-mono-meta text-xs uppercase tracking-widest text-[var(--accent)] inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" /> Rust Ecosystem
            </span>
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold tracking-tight mt-2">
              Built with Rust.
            </h1>
            <p className="text-lg text-secondary mt-3 max-w-2xl leading-relaxed">
              Discover fast, efficient, and thoughtfully crafted software powered by Rust.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Filters */}
        <div className="surface-card p-4 mb-8 flex flex-wrap items-center gap-2.5 text-sm">
          <span className="inline-flex items-center gap-1 text-xs font-mono-meta text-muted mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filter Rust stack:
          </span>

          <select
            aria-label="Application type"
            value={appType}
            onChange={(e) => setAppType(e.target.value)}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Types</option>
            <option value="Desktop Application">Desktop Application</option>
            <option value="CLI Tool">CLI Tool</option>
            <option value="Developer Library">Developer Library</option>
            <option value="Web Application">Web Application</option>
            <option value="Experimental Software">Experimental Software</option>
          </select>

          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <select
            aria-label="Platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            aria-label="License"
            value={license}
            onChange={(e) => setLicense(e.target.value)}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Licenses</option>
            {availableLicenses.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <select
            aria-label="Pricing"
            value={pricing}
            onChange={(e) => setPricing(e.target.value)}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Pricing</option>
            {PRICING.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-secondary hover:text-[var(--text-primary)]"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}

          <span className="ml-auto font-mono-meta text-xs text-muted">
            {filteredApps.length} verified Rust {filteredApps.length === 1 ? 'project' : 'projects'}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : hasFilters ? (
          filteredApps.length === 0 ? (
            <EmptyState
              title="No Rust applications match these filters"
              action={
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredApps.map((app) => (
                <AppCard key={app._id} app={app} />
              ))}
            </div>
          )
        ) : (
          <div>
            {renderSection(
              '1. Featured Rust Applications',
              'Editorial selections where Rust powers the core experience.',
              featuredRust
            )}
            {renderSection(
              '2. Rust Desktop Applications',
              'Native, low-memory desktop software built with Rust, Tauri, egui, or GPUI.',
              desktopRust
            )}
            {renderSection(
              '3. Rust Developer Tools',
              'Editors, language servers, and developer utilities built for speed.',
              devToolsRust
            )}
            {renderSection(
              '4. Rust CLI Utilities',
              'Fast command-line tools and terminal-first workflows.',
              cliRust
            )}
            {renderSection(
              '5. Rust-Based Productivity Apps',
              'File managers, downloaders, writing tools, and everyday utilities.',
              productivityRust
            )}
            {renderSection(
              '6. Recently Added Rust Projects',
              'Latest verified Rust-powered projects added to OpenShelf (including apps with Rust core components).',
              recentRust
            )}
          </div>
        )}
      </div>
    </div>
  );
}
