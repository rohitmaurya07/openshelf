import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

const PLATFORMS = [
  'Web',
  'Windows',
  'macOS',
  'Linux',
  'Android',
  'iOS',
  'Docker',
  'Self-Hosted',
  'Browser Extension',
  'CLI',
];

export function DiscoverPage({
  title = 'Discover Applications',
  subtitle = 'Browse verified software across categories, pricing models, and platforms.',
  preset = {},
}) {
  useDocumentTitle(title, subtitle);
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(q);
  const [openSource, setOpenSource] = useState(preset.openSource ?? (searchParams.get('openSource') || ''));
  const [pricing, setPricing] = useState(searchParams.get('pricing') || '');
  const [platform, setPlatform] = useState(searchParams.get('platform') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [sort, setSort] = useState(preset.sort || searchParams.get('sort') || 'popular');
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let active = true;
    async function loadApps() {
      setLoading(true);
      try {
        const params = {
          page,
          limit: 18,
          sort,
          ...(debouncedQ.trim() ? { q: debouncedQ.trim() } : {}),
          ...(openSource ? { openSource } : {}),
          ...(preset.licenseVerified ? { licenseVerified: preset.licenseVerified } : {}),
          ...(pricing ? { pricing } : {}),
          ...(platform ? { platform } : {}),
          ...(category ? { category } : {}),
          ...(preset.hiddenGem ? { hiddenGem: 'true' } : {}),
          ...(preset.type ? { type: preset.type } : {}),
        };
        const { data } = await api.get('/apps', { params });
        if (!active) return;
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadApps();
    return () => {
      active = false;
    };
  }, [debouncedQ, openSource, pricing, platform, category, sort, page, preset.hiddenGem, preset.type]);

  const clearFilters = () => {
    setQ('');
    setDebouncedQ('');
    setOpenSource(preset.openSource ?? '');
    setPricing('');
    setPlatform('');
    setCategory('');
    setSort(preset.sort || 'popular');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-hairline pb-6 mb-8">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">{title}</h1>
        <p className="text-secondary mt-2 max-w-2xl">{subtitle}</p>
      </div>

      {/* Filter & Search Bar */}
      <div className="surface-card p-4 mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by name, tag, publisher, or use case..."
              className="ui-input w-full pl-9 pr-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <select
            aria-label="Sort applications"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="ui-input px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
          >
            <option value="popular">Most Popular</option>
            <option value="editorial">Editorial Picks</option>
            <option value="newest">Newest Added</option>
            <option value="updated">Recently Updated</option>
            <option value="bookmarked">Most Bookmarked</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <span className="inline-flex items-center gap-1 text-xs font-mono-meta text-muted mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
          </span>

          {preset.openSource === undefined && (
            <select
              aria-label="Source availability"
              value={openSource}
              onChange={(e) => {
                setOpenSource(e.target.value);
                setPage(1);
              }}
              className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
            >
              <option value="">All Licenses</option>
              <option value="true">Open Source Only</option>
              <option value="false">Proprietary</option>
            </select>
          )}

          <select
            aria-label="Pricing model"
            value={pricing}
            onChange={(e) => {
              setPricing(e.target.value);
              setPage(1);
            }}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Pricing</option>
            <option value="Free">Free</option>
            <option value="Freemium">Freemium</option>
            <option value="Paid">Paid</option>
            <option value="Free Trial">Free Trial</option>
            <option value="Donation Supported">Donation Supported</option>
          </select>

          <select
            aria-label="Platform"
            value={platform}
            onChange={(e) => {
              setPlatform(e.target.value);
              setPage(1);
            }}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            aria-label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="ui-input px-2.5 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-secondary hover:text-[var(--text-primary)]"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>

          <span className="ml-auto font-mono-meta text-xs text-muted">
            {pagination.total} {pagination.total === 1 ? 'result' : 'results'}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching applications"
          description="Try broadening your search terms or clearing active filters."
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
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((app) => (
              <AppCard
                key={app._id}
                app={app}
                variant={preset.hiddenGem ? 'hidden-gem' : 'default'}
              />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="ui-btn px-3 py-1.5 text-sm border border-hairline bg-[var(--bg-surface)] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="font-mono-meta text-xs text-muted px-3">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                className="ui-btn px-3 py-1.5 text-sm border border-hairline bg-[var(--bg-surface)] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
