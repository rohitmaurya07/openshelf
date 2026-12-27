import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function SavedAppsPage() {
  useDocumentTitle('Saved Applications');
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/users/me/bookmarks')
      .then(({ data }) => setApps(data.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-hairline pb-6 mb-8">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">Saved Applications</h1>
        <p className="text-secondary mt-2">Your personal shelf of bookmarked software.</p>
      </div>

      {loading ? (
        <div className="text-sm text-secondary">Loading saved apps...</div>
      ) : apps.length === 0 ? (
        <EmptyState
          title="Your shelf is empty"
          description="Bookmark any application while browsing to keep it here for quick reference."
          action={<Link to="/discover" className="px-4 py-2 text-sm bg-[var(--accent)] text-white">Explore Apps</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {apps.map((app) => (
            <AppCard key={app._id} app={{ ...app, isBookmarked: true }} />
          ))}
        </div>
      )}
    </div>
  );
}
