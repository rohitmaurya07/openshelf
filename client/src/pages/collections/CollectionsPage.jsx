import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Award, Users } from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';

export function CollectionsPage() {
  useDocumentTitle('Collections', 'Editorial and community-curated software lists.');
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', visibility: 'public' });

  const load = () => {
    setLoading(true);
    api
      .get('/collections')
      .then(({ data }) => setCollections(data.items || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/collections', form);
      toast('Collection created', 'success');
      setCreating(false);
      setForm({ title: '', description: '', visibility: 'public' });
      navigate(`/collection/${data.item.slug}`);
    } catch (err) {
      toast(err.response?.data?.message || 'Could not create collection', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-hairline pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">Curated Collections</h1>
          <p className="text-secondary mt-2 max-w-2xl">
            Thoughtfully assembled software lists from our editorial desk and community members.
          </p>
        </div>
        {user ? (
          <button
            onClick={() => setCreating((v) => !v)}
            className="ui-btn inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] shrink-0"
          >
            <Plus className="w-4 h-4" /> New Collection
          </button>
        ) : (
          <Link to="/login" className="text-sm text-[var(--accent)] underline">
            Sign in to create a collection
          </Link>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="surface-card p-6 mb-8 max-w-xl space-y-4">
          <h2 className="font-editorial text-xl font-semibold">Create a Collection</h2>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Title</label>
            <input
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Essential CLI Utilities"
              className="ui-input w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="What ties these applications together?"
              className="ui-input w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Visibility</label>
            <select
              value={form.visibility}
              onChange={(e) => setForm((f) => ({ ...f, visibility: e.target.value }))}
              className="ui-input px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            >
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ui-btn px-4 py-2 text-sm bg-[var(--text-primary)] text-[var(--bg-canvas)]">
              Create Collection
            </button>
            <button type="button" onClick={() => setCreating(false)} className="px-3 py-2 text-sm text-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {collections.map((col) => (
            <Link
              key={col._id}
              to={`/collection/${col.slug}`}
              className="surface-card p-6 hover:border-[var(--text-primary)] transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-wider mb-2">
                  {col.isEditorial ? (
                    <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                      <Award className="w-3.5 h-3.5" /> Editorial Collection
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-muted">
                      <Users className="w-3.5 h-3.5" /> Community by @{col.creator?.username || 'member'}
                    </span>
                  )}
                </div>
                <h2 className="font-editorial text-xl font-semibold">{col.title}</h2>
                <p className="text-sm text-secondary mt-2 line-clamp-2">{col.description}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-hairline flex items-center justify-between text-xs font-mono-meta text-muted">
                <span>{col.applications?.length || 0} apps</span>
                <span>View collection &rarr;</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
