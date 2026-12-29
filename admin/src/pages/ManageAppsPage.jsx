import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Sparkles,
  Eye,
  EyeOff,
  Wand2,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../services/auth.jsx';
import { ApplicationFormModal } from '../components/ApplicationFormModal.jsx';
import { AiCompareModal } from '../components/AiCompareModal.jsx';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal.jsx';

export function ManageAppsPage() {
  const { user } = useAuth();
  const [apps, setApps] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [aiUpdatingId, setAiUpdatingId] = useState('');
  const [compareState, setCompareState] = useState({ open: false, existingApp: null, aiData: null });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [appsRes, catRes] = await Promise.all([
        api.get('/admin/apps', { params: { limit: 200 } }),
        api.get('/categories'),
      ]);
      setApps(appsRes.data.items || []);
      setCategories(catRes.data.items || []);
    } catch {
      setFeedback({ type: 'error', text: 'Failed to load applications.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      if (q && !app.name.toLowerCase().includes(q) && !app.tagline?.toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter) {
        const hasCat = (app.categoryIds || []).some(
          (c) => (typeof c === 'string' ? c : c._id) === categoryFilter
        );
        if (!hasCat) return false;
      }
      if (statusFilter === 'published' && !app.published) return false;
      if (statusFilter === 'draft' && app.published) return false;
      if (statusFilter === 'featured' && !app.featured) return false;
      return true;
    });
  }, [apps, searchQuery, categoryFilter, statusFilter]);

  const handleSaveApp = async (payload, appId) => {
    if (appId) {
      await api.patch(`/apps/${appId}`, payload);
      setFeedback({ type: 'success', text: `Updated ${payload.name}.` });
    } else {
      await api.post('/apps', payload);
      setFeedback({ type: 'success', text: `Added ${payload.name} to directory.` });
    }
    await loadData();
  };

  const handleToggleFlag = async (app, field) => {
    try {
      await api.patch(`/apps/${app._id}`, { [field]: !app[field] });
      setFeedback({ type: 'success', text: `Updated ${app.name}.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed.' });
    }
  };

  const handleUpdateWithAi = async (app) => {
    setAiUpdatingId(app._id);
    setFeedback({ type: '', text: '' });
    try {
      const { data } = await api.post('/admin/ai/research', {
        query: app.name,
        candidate: {
          name: app.name,
          website: app.officialWebsite || '',
          githubUrl: app.githubUrl || '',
          description: app.description || '',
        },
      });
      setCompareState({ open: true, existingApp: app, aiData: data.item });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || `AI update failed for ${app.name}.`,
      });
    } finally {
      setAiUpdatingId('');
    }
  };

  const handleApplyAiPatch = async (appId, patch) => {
    await api.patch(`/apps/${appId}`, patch);
    setFeedback({ type: 'success', text: 'Approved AI updates saved.' });
    await loadData();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/apps/${deleteTarget._id}`);
      setFeedback({ type: 'success', text: `${deleteTarget.name} deleted.` });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Delete failed.' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Manage Applications</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Edit, update with AI, publish/unpublish, or remove applications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingApp(null);
            setFormOpen(true);
          }}
          className="admin-btn admin-btn-primary"
        >
          <Plus className="w-4 h-4" /> Add Application
        </button>
      </div>

      {feedback.text && (
        <div
          className={`p-3 rounded-lg text-xs ${
            feedback.type === 'error'
              ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
              : 'bg-[var(--oss-bg)] text-[var(--oss-text)]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="admin-card p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by application name..."
            className="admin-input pl-8"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="admin-input sm:w-48"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="admin-input sm:w-40"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="featured">Featured</option>
        </select>
      </div>

      <div className="admin-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            <tr>
              <th className="py-2.5 px-3 font-medium">Application</th>
              <th className="py-2.5 px-3 font-medium">Category</th>
              <th className="py-2.5 px-3 font-medium">Status</th>
              <th className="py-2.5 px-3 font-medium">Featured</th>
              <th className="py-2.5 px-3 font-medium">Last Updated</th>
              <th className="py-2.5 px-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[var(--text-muted)]">
                  Loading applications...
                </td>
              </tr>
            ) : filteredApps.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[var(--text-muted)]">
                  No applications match the current filters.
                </td>
              </tr>
            ) : (
              filteredApps.map((app) => (
                <tr key={app._id} className="hover:bg-[var(--bg-subtle)]/50">
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2.5">
                      {app.logo ? (
                        <img
                          src={app.logo}
                          alt={app.name}
                          className="w-7 h-7 rounded object-cover border border-[var(--border-hairline)] shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center justify-center font-semibold text-[11px] shrink-0">
                          {app.name?.[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium truncate">{app.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate max-w-xs">
                          {app.tagline}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                    {(app.categoryIds || []).map((c) => c.name).filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(app, 'published')}
                      className={`admin-badge ${
                        app.published
                          ? 'bg-[var(--oss-bg)] text-[var(--oss-text)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      {app.published ? (
                        <>
                          <Eye className="w-3 h-3" /> Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" /> Draft
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(app, 'featured')}
                      className={`admin-badge ${
                        app.featured
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {app.featured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-[var(--text-muted)] whitespace-nowrap">
                    {app.updatedAt ? new Date(app.updatedAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => {
                          setEditingApp(app);
                          setFormOpen(true);
                        }}
                        className="p-1.5 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Update with AI"
                        disabled={aiUpdatingId === app._id}
                        onClick={() => handleUpdateWithAi(app)}
                        className="p-1.5 rounded hover:bg-[var(--bg-subtle)] text-[var(--accent)] disabled:opacity-40"
                      >
                        <Wand2 className={`w-3.5 h-3.5 ${aiUpdatingId === app._id ? 'animate-pulse' : ''}`} />
                      </button>
                      {user?.role === 'admin' && (
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => setDeleteTarget(app)}
                          className="p-1.5 rounded hover:bg-[var(--danger-bg)] text-[var(--danger-text)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ApplicationFormModal
        isOpen={formOpen}
        initialApp={editingApp}
        categories={categories}
        onClose={() => {
          setFormOpen(false);
          setEditingApp(null);
        }}
        onSave={handleSaveApp}
      />

      <AiCompareModal
        isOpen={compareState.open}
        existingApp={compareState.existingApp}
        aiData={compareState.aiData}
        onClose={() => setCompareState({ open: false, existingApp: null, aiData: null })}
        onApply={handleApplyAiPatch}
      />

      <DeleteConfirmModal
        target={deleteTarget}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
