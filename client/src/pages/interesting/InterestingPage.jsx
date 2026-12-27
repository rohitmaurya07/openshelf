import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function InterestingPage() {
  useDocumentTitle(
    'Interesting Applications',
    'Hidden gems, independent tools, and experimental software selected for originality and craft.'
  );

  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/apps', { params: { interesting: 'true', limit: 60, sort: 'editorial' } })
      .then(({ data }) => setApps(data.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="-mt-[76px] border-b border-hairline bg-[var(--bg-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-14">
          <span className="font-mono-meta text-xs uppercase tracking-widest text-[var(--accent)] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Editorial Discovery
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold mt-2">
            Interesting Applications
          </h1>
          <p className="text-lg text-secondary mt-3 max-w-2xl leading-relaxed">
            Hidden gems, independent projects, experimental tools, and unusual utilities chosen for
            originality and craft—not star counts.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : apps.length === 0 ? (
          <EmptyState title="No interesting applications found" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {apps.map((app) => (
              <div key={app._id} className="flex flex-col">
                <AppCard
                  app={{
                    ...app,
                    hiddenGemReason:
                      app.hiddenGemReason || app.editorial?.whyRecommend || app.editorial?.whatInteresting || '',
                  }}
                  variant="hidden-gem"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
