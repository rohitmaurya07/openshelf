import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Award,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard');
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [apps, setApps] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState({ name: '', description: '' });

  const loadAll = async () => {
    try {
      const [dashRes, subRes, appRes, catRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/submissions'),
        api.get('/admin/apps'),
        api.get('/categories'),
      ]);
      setDashboard(dashRes.data);
      setSubmissions(subRes.data.items || []);
      setApps(appRes.data.items || []);
      setCategories(catRes.data.items || []);
    } catch {
      toast('Failed to load admin data', 'error');
    }

    api.get('/admin/users').then(({ data }) => setUsers(data.items || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleReviewSubmission = async (id, status) => {
    const notes = window.prompt(`Optional moderation note for "${status}":`, '') ?? '';
    try {
      await api.patch(`/admin/submissions/${id}`, { status, moderationNotes: notes });
      toast(`Submission marked ${status}`, 'success');
      loadAll();
    } catch (err) {
      toast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const handleToggleAppFlag = async (app, field) => {
    try {
      await api.patch(`/apps/${app._id}`, { [field]: !app[field] });
      toast(`Updated ${app.name}`, 'success');
      loadAll();
    } catch {
      toast('Update failed', 'error');
    }
  };

  const handleVerifyApp = async (id) => {
    try {
      await api.post(`/admin/apps/${id}/verify`, {});
      toast('Verification timestamp updated', 'success');
      loadAll();
    } catch {
      toast('Verification failed', 'error');
    }
  };

  const handleRefreshGitHub = async (id) => {
    try {
      await api.post(`/admin/apps/${id}/refresh-github`);
      toast('GitHub metadata refreshed', 'success');
      loadAll();
    } catch (err) {
      toast(err.response?.data?.message || 'GitHub sync failed', 'error');
    }
  };

  const handleDeleteApp = async (app) => {
    if (!window.confirm(`Permanently delete ${app.name}?`)) return;
    try {
      await api.delete(`/apps/${app._id}`);
      toast('Application deleted', 'success');
      loadAll();
    } catch {
      toast('Delete failed', 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', newCat);
      setNewCat({ name: '', description: '' });
      toast('Category created', 'success');
      loadAll();
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to create category', 'error');
    }
  };

  const handleUserRole = async (id, role) => {
    try {
      await api.patch(`/admin/users/${id}`, { role });
      toast('User role updated', 'success');
      loadAll();
    } catch {
      toast('Could not update role', 'error');
    }
  };

  const stats = dashboard?.stats;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-hairline pb-5 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
            Editorial Operations
          </span>
          <h1 className="font-editorial text-3xl font-semibold mt-1">Admin Dashboard</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {['overview', 'submissions', 'apps', 'categories', 'users'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`ui-chip px-3.5 py-1.5 text-xs font-mono-meta uppercase border ${
                tab === t
                  ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'border-hairline bg-[var(--bg-surface)] text-secondary'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ['Total Apps', stats.totalApplications],
              ['Published', stats.publishedApplications],
              ['Pending Submissions', stats.pendingSubmissions],
              ['Total Users', stats.totalUsers],
              ['Bookmarks', stats.totalBookmarks],
              ['Upvotes', stats.totalUpvotes],
              ['Reviews', stats.totalReviews],
              ['Open Reports', stats.openReports],
            ].map(([label, val]) => (
              <div key={label} className="surface-card p-5">
                <span className="font-mono-meta text-xs uppercase text-muted">{label}</span>
                <div className="font-editorial text-3xl font-semibold mt-1">{val}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'submissions' && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <p className="text-sm text-muted">No submissions in queue.</p>
          ) : (
            submissions.map((sub) => (
              <div key={sub._id} className="surface-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-editorial text-lg font-semibold">{sub.applicationData?.name}</h3>
                    <span className="font-mono-meta text-[11px] uppercase px-2 py-0.5 bg-[var(--bg-subtle)] border border-hairline">
                      {sub.status}
                    </span>
                  </div>
                  <p className="text-sm text-secondary">{sub.applicationData?.description}</p>
                  <div className="text-xs font-mono-meta text-muted">
                    {sub.applicationData?.officialWebsite} &middot; by @{sub.submittedBy?.username}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleReviewSubmission(sub._id, 'approved')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-[var(--oss-bg)] text-[var(--oss-text)] border border-[var(--oss-border)]"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => handleReviewSubmission(sub._id, 'needs_changes')}
                    className="px-3 py-1.5 text-xs border border-hairline"
                  >
                    Needs Changes
                  </button>
                  <button
                    onClick={() => handleReviewSubmission(sub._id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-red-600 border border-hairline"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'apps' && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-[var(--bg-subtle)] font-mono-meta text-xs uppercase text-muted">
                <th className="p-3">Application</th>
                <th className="p-3">Pricing / OSS</th>
                <th className="p-3">Curation Flags</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {apps.map((app) => (
                <tr key={app._id}>
                  <td className="p-3">
                    <Link to={`/app/${app.slug}`} className="font-medium hover:text-[var(--accent)]">
                      {app.name}
                    </Link>
                    <div className="text-xs text-muted font-mono-meta">/{app.slug}</div>
                  </td>
                  <td className="p-3 text-xs font-mono-meta">
                    {app.pricingModel} &middot; {app.isOpenSource ? app.license || 'OSS' : 'Proprietary'}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => handleToggleAppFlag(app, 'published')}
                        className={`px-2 py-0.5 text-xs border ${
                          app.published ? 'bg-[var(--oss-bg)] text-[var(--oss-text)]' : 'text-muted'
                        }`}
                      >
                        {app.published ? 'Published' : 'Draft'}
                      </button>
                      <button
                        onClick={() => handleToggleAppFlag(app, 'editorPick')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs border ${
                          app.editorPick ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-muted'
                        }`}
                      >
                        <Award className="w-3 h-3" /> Pick
                      </button>
                      <button
                        onClick={() => handleToggleAppFlag(app, 'hiddenGem')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs border ${
                          app.hiddenGem ? 'border-[var(--text-primary)]' : 'text-muted'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" /> Gem
                      </button>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleVerifyApp(app._id)}
                        title="Mark verified now"
                        className="p-1.5 border border-hairline hover:bg-[var(--bg-subtle)]"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </button>
                      {app.githubUrl && (
                        <button
                          onClick={() => handleRefreshGitHub(app._id)}
                          title="Refresh GitHub metadata"
                          className="p-1.5 border border-hairline hover:bg-[var(--bg-subtle)]"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteApp(app)}
                        title="Delete"
                        className="p-1.5 border border-hairline text-red-600 hover:bg-[var(--bg-subtle)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <form onSubmit={handleCreateCategory} className="surface-card p-5 space-y-3 h-fit">
            <h3 className="font-editorial text-lg font-semibold">Add Category</h3>
            <input
              required
              placeholder="Category name"
              value={newCat.name}
              onChange={(e) => setNewCat((c) => ({ ...c, name: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={newCat.description}
              onChange={(e) => setNewCat((c) => ({ ...c, description: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
            <button type="submit" className="px-4 py-2 text-xs bg-[var(--text-primary)] text-[var(--bg-canvas)]">
              Create Category
            </button>
          </form>

          <div className="md:col-span-2 surface-card divide-y divide-[var(--border-hairline)]">
            {categories.map((cat) => (
              <div key={cat._id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium">{cat.name}</span>
                  <span className="ml-2 font-mono-meta text-xs text-muted">/{cat.slug}</span>
                </div>
                <span className="font-mono-meta text-xs text-muted">{cat.applicationCount} apps</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-[var(--bg-subtle)] font-mono-meta text-xs uppercase text-muted">
                <th className="p-3">User</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="p-3">
                    <div className="font-medium">{u.name}</div>
                    <div className="font-mono-meta text-xs text-muted">@{u.username}</div>
                  </td>
                  <td className="p-3 text-secondary">{u.email}</td>
                  <td className="p-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleUserRole(u._id, e.target.value)}
                      className="px-2 py-1 border border-hairline bg-[var(--bg-canvas)] text-xs"
                    >
                      <option value="user">user</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
