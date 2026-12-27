import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, X, Plus } from 'lucide-react';
import { api } from '../../services/api.js';
import { useCompare } from '../../context/CompareContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppLogo } from '../../components/common/AppLogo.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function ComparePage() {
  useDocumentTitle('Compare Applications', 'Side-by-side comparison of software pricing, licenses, and platforms.');
  const [searchParams, setSearchParams] = useSearchParams();
  const { slugs, toggleCompare, clearCompare } = useCompare();

  const urlSlugs = searchParams.get('slugs');
  const activeSlugs = urlSlugs ? urlSlugs.split(',').filter(Boolean) : slugs;

  const [apps, setApps] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [addSlug, setAddSlug] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/apps', { params: { limit: 48 } }).then(({ data }) => setCatalog(data.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (activeSlugs.length === 0) {
      setApps([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get('/apps/compare', { params: { slugs: activeSlugs.join(',') } })
      .then(({ data }) => setApps(data.items || []))
      .finally(() => setLoading(false));
  }, [activeSlugs.join(',')]);

  const handleAdd = () => {
    if (!addSlug) return;
    const next = Array.from(new Set([...activeSlugs, addSlug])).slice(0, 4);
    setSearchParams({ slugs: next.join(',') });
    if (!slugs.includes(addSlug)) toggleCompare(addSlug);
    setAddSlug('');
  };

  const handleRemove = (slug) => {
    const next = activeSlugs.filter((s) => s !== slug);
    setSearchParams(next.length ? { slugs: next.join(',') } : {});
    if (slugs.includes(slug)) toggleCompare(slug);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-hairline pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">Compare Applications</h1>
          <p className="text-secondary mt-2">
            Side-by-side comparison of verified metadata. Unavailable fields are explicitly marked.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={addSlug}
            onChange={(e) => setAddSlug(e.target.value)}
            className="ui-input px-3 py-2 border border-hairline bg-[var(--bg-surface)] text-sm"
          >
            <option value="">Add app to compare...</option>
            {catalog.map((a) => (
              <option key={a._id} value={a.slug}>{a.name}</option>
            ))}
          </select>
          <button
            onClick={handleAdd}
            disabled={!addSlug}
            className="ui-btn inline-flex items-center gap-1 px-3 py-2 text-sm bg-[var(--text-primary)] text-[var(--bg-canvas)] disabled:opacity-40"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
          {activeSlugs.length > 0 && (
            <button
              onClick={() => {
                clearCompare();
                setSearchParams({});
              }}
              className="ui-btn px-3 py-2 text-sm border border-hairline text-secondary"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-secondary">Loading comparison...</div>
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications selected"
          description="Pick up to 4 applications above or click Compare on any application card."
          action={<Link to="/discover" className="px-4 py-2 text-sm bg-[var(--accent)] text-white">Browse Catalog</Link>}
        />
      ) : (
        <div className="surface-card overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-[var(--bg-subtle)]">
                <th className="p-4 font-mono-meta text-xs uppercase text-muted w-48">Dimension</th>
                {apps.map((app) => (
                  <th key={app._id} className="p-4 min-w-[220px] align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/app/${app.slug}`} className="flex items-center gap-2.5 group">
                        <AppLogo name={app.name} logo={app.logo} size="sm" />
                        <span className="font-editorial text-base font-semibold group-hover:text-[var(--accent)]">
                          {app.name}
                        </span>
                      </Link>
                      <button
                        onClick={() => handleRemove(app.slug)}
                        aria-label={`Remove ${app.name}`}
                        className="text-muted hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">Pricing</td>
                {apps.map((a) => <td key={a._id} className="p-4">{a.pricingModel || 'Not available'}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">Open Source</td>
                {apps.map((a) => (
                  <td key={a._id} className="p-4">{a.isOpenSource ? 'Yes' : 'No (Proprietary)'}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">License</td>
                {apps.map((a) => (
                  <td key={a._id} className="p-4 font-mono-meta text-xs">
                    {a.isOpenSource
                      ? a.licenseVerified
                        ? a.license
                        : 'License not verified'
                      : a.license || 'Not available'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">Hosting Model</td>
                {apps.map((a) => <td key={a._id} className="p-4">{a.hostingModel || 'Not available'}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">Platforms</td>
                {apps.map((a) => (
                  <td key={a._id} className="p-4">
                    {a.platforms?.length ? a.platforms.join(', ') : 'Not available'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">Main Features</td>
                {apps.map((a) => (
                  <td key={a._id} className="p-4 text-secondary">
                    {a.editorial?.advantages?.length ? a.editorial.advantages.join(' • ') : a.tagline || 'Not available'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">GitHub Stars</td>
                {apps.map((a) => (
                  <td key={a._id} className="p-4 font-mono-meta">
                    {typeof a.githubMetadata?.stars === 'number'
                      ? a.githubMetadata.stars.toLocaleString()
                      : 'Not available'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-mono-meta text-xs uppercase text-muted">Website</td>
                {apps.map((a) => (
                  <td key={a._id} className="p-4">
                    {a.officialWebsite ? (
                      <a
                        href={a.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                      >
                        Visit <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      'Not available'
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
