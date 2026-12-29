import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shuffle,
  ArrowRight,
  ExternalLink,
  GitBranch,
  Check,
  Sparkles,
  Layers,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { AppLogo } from '../common/AppLogo.jsx';

export function RandomFeaturedApp() {
  const [app, setApp] = useState(null);
  const [hasAlternatives, setHasAlternatives] = useState(false);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');

  const fetchRandomApp = useCallback(async (excludeId = '') => {
    try {
      setError('');
      const params = excludeId ? { exclude: excludeId } : {};
      const { data } = await api.get('/apps/random', { params });
      setApp(data.item || null);
      setHasAlternatives(Boolean(data.hasAlternatives));
    } catch {
      setError('Unable to load a featured discovery right now.');
    } finally {
      setLoading(false);
      setSwitching(false);
    }
  }, []);

  useEffect(() => {
    fetchRandomApp();
  }, [fetchRandomApp]);

  const handleDiscoverAnother = () => {
    if (!hasAlternatives || switching) return;
    setSwitching(true);
    fetchRandomApp(app?._id || '');
  };

  if (loading) {
    return (
      <section className="border-b border-hairline bg-[var(--bg-canvas)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="rounded-xl border border-hairline bg-[var(--bg-surface)] p-6 sm:p-8 animate-pulse">
            <div className="h-4 w-40 bg-[var(--bg-subtle)] rounded mb-4" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 h-44 bg-[var(--bg-subtle)] rounded-lg" />
              <div className="lg:col-span-8 space-y-3">
                <div className="h-7 w-1/2 bg-[var(--bg-subtle)] rounded" />
                <div className="h-4 w-3/4 bg-[var(--bg-subtle)] rounded" />
                <div className="h-16 w-full bg-[var(--bg-subtle)] rounded" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error || !app) {
    return null;
  }

  const features = (app.editorial?.advantages || []).slice(0, 4);
  const useCases = (app.editorial?.bestSuitedFor || []).slice(0, 4);
  const technologies = Array.from(
    new Set([
      ...(app.techStack?.languages || []),
      ...(app.techStack?.frameworks || []),
      ...(app.techStack?.databases || []),
    ])
  ).slice(0, 6);

  return (
    <section className="border-b border-hairline bg-[var(--bg-canvas)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            <span className="font-mono-meta text-xs uppercase tracking-widest text-[var(--accent)]">
              Discover a Random Application
            </span>
          </div>

          <button
            type="button"
            onClick={handleDiscoverAnother}
            disabled={!hasAlternatives || switching}
            className="ui-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-hairline bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 transition-colors"
            title={hasAlternatives ? 'Pick another random application' : 'Only one published application available'}
          >
            <Shuffle className={`w-3.5 h-3.5 ${switching ? 'animate-spin' : ''}`} />
            {switching ? 'Picking...' : 'Discover Another'}
          </button>
        </div>

        <div
          className={`rounded-xl border border-hairline bg-[var(--bg-surface)] p-6 sm:p-8 transition-opacity duration-200 ${
            switching ? 'opacity-60' : 'opacity-100'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left column: Logo + quick identity & links */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-5 p-5 rounded-lg border border-hairline bg-[var(--bg-canvas)]">
              <div className="flex items-start gap-4">
                <AppLogo
                  src={app.logo}
                  name={app.name}
                  className="w-16 h-16 rounded-xl shrink-0 border border-hairline"
                />
                <div className="min-w-0">
                  <h2 className="font-editorial text-2xl font-semibold leading-tight truncate">
                    {app.name}
                  </h2>
                  <p className="text-xs text-secondary mt-1 line-clamp-2">{app.tagline}</p>
                  {app.categoryIds?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {app.categoryIds.slice(0, 2).map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          className="ui-chip px-2 py-0.5 text-[11px] border border-hairline bg-[var(--bg-surface)] text-secondary hover:text-[var(--text-primary)]"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {technologies.length > 0 && (
                <div>
                  <p className="font-mono-meta text-[10px] uppercase tracking-wider text-muted mb-2 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Technologies Used
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {technologies.map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 text-[11px] rounded bg-[var(--bg-surface)] border border-hairline text-secondary"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2 border-t border-hairline">
                <Link
                  to={`/app/${app.slug}`}
                  className="ui-btn w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
                >
                  Explore Application <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {app.officialWebsite && (
                    <a
                      href={app.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ui-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs border border-hairline bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Website
                    </a>
                  )}
                  {app.githubUrl && (
                    <a
                      href={app.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ui-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs border border-hairline bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      View on GitHub
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Right column: What it does, key features, use cases */}
            <div className="lg:col-span-8 space-y-5">
              <div>
                <h3 className="font-mono-meta text-[11px] uppercase tracking-wider text-muted mb-1.5">
                  What It Does
                </h3>
                <p className="text-sm sm:text-base text-secondary leading-relaxed">
                  {app.description}
                </p>
              </div>

              {(features.length > 0 || useCases.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-hairline">
                  {features.length > 0 && (
                    <div>
                      <h4 className="font-mono-meta text-[11px] uppercase tracking-wider text-muted mb-2.5">
                        Key Features
                      </h4>
                      <ul className="space-y-1.5">
                        {features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs sm:text-sm text-secondary">
                            <Check className="w-3.5 h-3.5 text-[var(--oss-text)] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {useCases.length > 0 && (
                    <div>
                      <h4 className="font-mono-meta text-[11px] uppercase tracking-wider text-muted mb-2.5">
                        Main Use Cases
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {useCases.map((uc) => (
                          <span
                            key={uc}
                            className="ui-chip px-2.5 py-1 text-xs border border-hairline bg-[var(--bg-canvas)] text-secondary"
                          >
                            {uc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
