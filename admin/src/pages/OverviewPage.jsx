import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, AppWindow, ArrowRight } from 'lucide-react';
import { api } from '../services/api.js';

export function OverviewPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then(({ data }) => setDashboard(data))
      .catch(() => setError('Failed to load overview statistics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="admin-card p-8 text-center text-xs text-[var(--text-muted)]">Loading overview...</div>;
  }

  if (error) {
    return <div className="admin-card p-6 text-xs text-[var(--danger-text)]">{error}</div>;
  }

  const stats = dashboard?.stats || {};
  const categoryStats = dashboard?.categoryStats || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard Overview</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Live directory metrics and quick actions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/ai-assistant" className="admin-btn admin-btn-accent">
            <Sparkles className="w-4 h-4" /> AI Application Assistant
          </Link>
          <Link to="/applications" className="admin-btn admin-btn-primary">
            <AppWindow className="w-4 h-4" /> Manage Applications
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Applications', value: stats.totalApplications ?? 0 },
          { label: 'Published', value: stats.publishedApplications ?? 0 },
          { label: 'Drafts', value: stats.draftApplications ?? 0 },
          { label: 'Featured', value: stats.featuredApplications ?? 0 },
        ].map((metric) => (
          <div key={metric.label} className="admin-card p-4">
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              {metric.label}
            </p>
            <p className="text-2xl font-semibold mt-1">{metric.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="admin-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Category Breakdown</h2>
            <span className="text-xs text-[var(--text-muted)]">{categoryStats.length} categories</span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)] max-h-72 overflow-y-auto">
            {categoryStats.map((cat) => (
              <div key={cat._id} className="py-2 flex items-center justify-between text-xs">
                <span className="font-medium">{cat.name}</span>
                <span className="text-[var(--text-muted)]">{cat.count} apps</span>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Recently Updated</h2>
            <Link
              to="/applications"
              className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {(dashboard?.recentActivity?.applications || []).map((item) => (
              <div key={item._id} className="py-2 flex items-center justify-between text-xs">
                <span className="font-medium truncate">{item.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.featured && <span className="admin-badge">Featured</span>}
                  <span className="admin-badge">{item.published ? 'Published' : 'Draft'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
