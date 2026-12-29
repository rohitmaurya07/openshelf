import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  Star,
  GitBranch,
  Sparkles,
  Plus,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { AppLogo } from '../../components/common/AppLogo.jsx';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';
import { RandomFeaturedApp } from '../../components/home/RandomFeaturedApp.jsx';
import { BRAND } from '../../config/brand.js';

export function HomePage() {
  useDocumentTitle('', BRAND.description);
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    featured: [],
    openSource: [],
    interesting: [],
    hiddenGems: [],
    trending: [],
    categories: [],
    collections: [],
  });

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [featuredRes, ossRes, indieRes, gemsRes, trendingRes, catRes, colRes] =
          await Promise.all([
            api.get('/apps/featured'),
            api.get('/apps', { params: { openSource: 'true', limit: 6, sort: 'popular' } }),
            api.get('/apps', { params: { limit: 6, sort: 'newest' } }),
            api.get('/apps/hidden-gems'),
            api.get('/apps/trending', { params: { period: 'week' } }),
            api.get('/categories'),
            api.get('/collections', { params: { editorial: 'true', limit: 6 } }),
          ]);

        if (!active) return;
        setData({
          featured: featuredRes.data.items || [],
          openSource: ossRes.data.items || [],
          interesting: indieRes.data.items || [],
          hiddenGems: (gemsRes.data.items || []).slice(0, 4),
          trending: (trendingRes.data.items || []).slice(0, 6),
          categories: (catRes.data.items || []).slice(0, 12),
          collections: colRes.data.items || [],
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (!searchInput.trim()) {
      navigate('/discover');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(searchInput.trim())}`);
  };

  return (
    <div>
      {/* Section 2: Hero */}
      <section className="-mt-[76px] border-b border-hairline bg-[var(--bg-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-16 md:pt-36 md:pb-24">
          <div className="max-w-3xl mx-auto text-center">
            <span className="ui-chip inline-flex items-center px-3.5 py-1 border border-hairline bg-[var(--bg-canvas)] font-mono-meta text-[11px] uppercase tracking-widest text-[var(--accent)]">
              Curated Software Directory
            </span>
            <h1 className="font-editorial text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.08] mt-4">
              Discover software worth discovering.
            </h1>
            <p className="text-base sm:text-lg text-secondary mt-5 leading-relaxed max-w-2xl mx-auto">
              Explore open-source projects, hidden gems, and thoughtfully curated applications that
              make the digital world more interesting.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl mx-auto"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by app, use case, tag, or license..."
                  className="ui-input w-full pl-10 pr-4 py-3 border border-hairline bg-[var(--bg-canvas)] text-sm shadow-xs focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
              <button
                type="submit"
                className="ui-btn px-6 py-3 bg-[var(--text-primary)] text-[var(--bg-canvas)] text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
              >
                Search Catalog
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/discover"
                className="ui-btn inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors"
              >
                Explore Applications <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/open-source"
                className="ui-btn inline-flex items-center gap-1.5 px-5 py-2.5 text-sm border border-hairline bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--oss-text)]" />
                Open-Source Discovery
              </Link>
            </div>

            {data.categories.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="font-mono-meta text-muted uppercase mr-1">Popular:</span>
                {data.categories.slice(0, 5).map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className="ui-chip px-3 py-1 border border-hairline bg-[var(--bg-canvas)] text-secondary hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2.5: Random Featured Application Discovery */}
      <RandomFeaturedApp />

      {/* Section 3: Editor's Picks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
          <div>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-muted">
              01 / Curated Selection
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Editor&apos;s Picks
            </h2>
          </div>
          <Link to="/discover?sort=editorial" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.featured.slice(0, 6).map((app, idx) => (
              <div key={app._id} className={idx === 0 ? 'md:col-span-2 lg:col-span-2' : ''}>
                <AppCard app={app} variant={idx === 0 ? 'featured' : 'default'} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 4: Explore Open Source */}
      <section className="border-y border-hairline bg-[var(--bg-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
            <div>
              <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--oss-text)]">
                02 / Verified Source &amp; Licenses
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
                Explore Open Source
              </h2>
            </div>
            <Link to="/open-source" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
              All open source <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.openSource.map((app) => (
              <div key={app._id} className="surface-card bg-[var(--bg-canvas)] p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/app/${app.slug}`} className="flex items-center gap-3 min-w-0">
                      <AppLogo name={app.name} logo={app.logo} size="sm" />
                      <div className="min-w-0">
                        <h3 className="font-editorial font-semibold truncate hover:text-[var(--accent)]">
                          {app.name}
                        </h3>
                        <span className="font-mono-meta text-[11px] text-[var(--oss-text)]">
                          {app.licenseVerified ? app.license : 'License not verified'}
                        </span>
                      </div>
                    </Link>
                    <a
                      href={app.githubUrl || app.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono-meta text-secondary hover:text-[var(--text-primary)] inline-flex items-center gap-1 shrink-0"
                    >
                      Repo <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-sm text-secondary mt-3 line-clamp-2">{app.tagline}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs font-mono-meta text-muted">
                  <div className="flex items-center gap-3">
                    {app.githubMetadata?.stars > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5" />
                        {app.githubMetadata.stars.toLocaleString()}
                      </span>
                    )}
                    {app.githubMetadata?.language && (
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5" />
                        {app.githubMetadata.language}
                      </span>
                    )}
                  </div>
                  <span>
                    {app.githubMetadata?.pushedAt
                      ? `Updated ${new Date(app.githubMetadata.pushedAt).toLocaleDateString()}`
                      : 'Verified catalog entry'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Interesting Apps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
          <div>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-muted">
              03 / Creative &amp; Independent
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Interesting Applications
            </h2>
          </div>
          <Link to="/interesting" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
            Explore more <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.interesting.map((app) => (
            <AppCard key={app._id} app={app} />
          ))}
        </div>
      </section>

      {/* Section 6: Hidden Gems */}
      <section className="border-y border-hairline bg-[var(--bg-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
            <div>
              <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> 04 / Editorial Judgment
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
                Hidden Gems
              </h2>
            </div>
            <Link to="/hidden-gems" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
              All hidden gems <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {data.hiddenGems.map((app) => (
              <AppCard key={app._id} app={app} variant="hidden-gem" />
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Browse Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
          <div>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-muted">
              05 / Index
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Browse Categories
            </h2>
          </div>
          <Link to="/categories" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
            All categories <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {data.categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/category/${cat.slug}`}
              className="surface-card p-4 hover:border-[var(--text-primary)] transition-colors flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <h3 className="font-medium text-sm truncate">{cat.name}</h3>
                <span className="font-mono-meta text-xs text-muted">
                  {cat.applicationCount} {cat.applicationCount === 1 ? 'app' : 'apps'}
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Section 8: Trending Applications */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
          <div>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-muted">
              06 / Community Signal — This Week
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Trending Applications
            </h2>
          </div>
          <Link to="/trending" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
            Full rankings <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.trending.map((app) => (
            <AppCard key={app._id} app={app} />
          ))}
        </div>
      </section>

      {/* Section 9: Curated Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
          <div>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-muted">
              07 / Reading Lists
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Curated Collections
            </h2>
          </div>
          <Link to="/collections" className="text-sm text-[var(--accent)] hover:underline inline-flex items-center gap-1">
            Browse collections <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.collections.map((col) => (
            <Link
              key={col._id}
              to={`/collection/${col.slug}`}
              className="surface-card p-6 hover:border-[var(--text-primary)] transition-colors flex flex-col justify-between"
            >
              <div>
                <span className="font-mono-meta text-[11px] uppercase tracking-wider text-[var(--accent)]">
                  {col.isEditorial ? 'Editorial Collection' : 'Community Collection'}
                </span>
                <h3 className="font-editorial text-xl font-semibold mt-2">{col.title}</h3>
                <p className="text-sm text-secondary mt-2 line-clamp-2">{col.description}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-hairline flex items-center justify-between text-xs text-muted font-mono-meta">
                <span>{col.applications?.length || 0} applications</span>
                <span>Open list &rarr;</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 10: Community Submissions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="surface-card p-8 md:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
              Community Curation
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-2">
              Know a remarkable tool that belongs on OpenShelf?
            </h2>
            <p className="text-sm text-secondary mt-2 leading-relaxed">
              Submit open-source utilities, independent web apps, or thoughtful software. Every
              submission is reviewed for accuracy, licensing, and genuine craft.
            </p>
          </div>
          <Link
            to="/submit"
            className="ui-btn inline-flex items-center gap-2 px-5 py-3 bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] shrink-0"
          >
            <Plus className="w-4 h-4" />
            Submit an Application
          </Link>
        </div>
      </section>
    </div>
  );
}
