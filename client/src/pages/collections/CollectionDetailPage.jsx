import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Bookmark, Share2, Plus, Trash2, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function CollectionDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [collection, setCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allApps, setAllApps] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState('');

  useDocumentTitle(collection?.title || 'Collection', collection?.description);

  const load = () => {
    setLoading(true);
    api
      .get(`/collections/${slug}`)
      .then(({ data }) => setCollection(data.item))
      .catch(() => setCollection(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [slug]);

  const isOwner = user && collection && (String(user._id) === String(collection.creator?._id) || user.role === 'admin');

  useEffect(() => {
    if (isOwner && allApps.length === 0) {
      api.get('/apps', { params: { limit: 48 } }).then(({ data }) => setAllApps(data.items || [])).catch(() => {});
    }
  }, [isOwner, allApps.length]);

  const handleSaveCollection = async () => {
    if (!user) {
      toast('Sign in to save collections', 'info');
      return;
    }
    const { data } = await api.post(`/collections/${collection._id}/save`);
    setCollection((c) => ({ ...c, isSaved: data.saved }));
    toast(data.saved ? 'Collection saved' : 'Removed from saved collections', 'success');
  };

  const handleAddApp = async () => {
    if (!selectedAppId) return;
    const currentIds = (collection.applications || []).map((a) => a._id);
    if (currentIds.includes(selectedAppId)) return;
    await api.patch(`/collections/${collection._id}`, {
      applications: [...currentIds, selectedAppId],
    });
    setSelectedAppId('');
    toast('Application added to collection', 'success');
    load();
  };

  const handleRemoveApp = async (appId) => {
    const nextIds = (collection.applications || []).map((a) => a._id).filter((id) => id !== appId);
    await api.patch(`/collections/${collection._id}`, { applications: nextIds });
    toast('Removed from collection', 'success');
    load();
  };

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    toast('Collection link copied', 'success');
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-sm text-secondary">Loading collection...</div>;
  }

  if (!collection) {
    return (
      <EmptyState
        title="Collection not found"
        action={<Link to="/collections" className="text-sm text-[var(--accent)] underline">All collections</Link>}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <Link to="/collections" className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-muted hover:text-[var(--text-primary)] mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> All Collections
      </Link>

      <div className="surface-card p-6 md:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
              {collection.isEditorial ? 'Editorial Collection' : `Curated by @${collection.creator?.username}`}
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">{collection.title}</h1>
            {collection.description && (
              <p className="text-secondary mt-2 max-w-2xl">{collection.description}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSaveCollection}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm border ${
                collection.isSaved
                  ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-hairline hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${collection.isSaved ? 'fill-current' : ''}`} />
              {collection.isSaved ? 'Saved' : 'Save List'}
            </button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-hairline hover:bg-[var(--bg-subtle)]"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>
        </div>

        {isOwner && (
          <div className="mt-6 pt-4 border-t border-hairline flex flex-wrap items-center gap-2">
            <select
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
              className="px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm min-w-[240px]"
            >
              <option value="">Add an application to this collection...</option>
              {allApps.map((a) => (
                <option key={a._id} value={a._id}>{a.name}</option>
              ))}
            </select>
            <button
              onClick={handleAddApp}
              disabled={!selectedAppId}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm bg-[var(--text-primary)] text-[var(--bg-canvas)] disabled:opacity-40"
            >
              <Plus className="w-4 h-4" /> Add App
            </button>
          </div>
        )}
      </div>

      {collection.applications?.length === 0 ? (
        <EmptyState title="No applications in this collection yet" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {collection.applications.map((app) => (
            <div key={app._id} className="relative">
              <AppCard app={app} />
              {isOwner && (
                <button
                  onClick={() => handleRemoveApp(app._id)}
                  title="Remove from collection"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                >
                  <Trash2 className="w-3 h-3" /> Remove from list
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
