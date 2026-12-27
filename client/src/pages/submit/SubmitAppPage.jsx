import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

const PLATFORMS = ['Web', 'Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Browser Extension', 'CLI'];

export function SubmitAppPage() {
  useDocumentTitle('Submit an Application', 'Recommend a noteworthy app for editorial review.');
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    tagline: '',
    officialWebsite: '',
    description: '',
    logo: '',
    categoryIds: [],
    pricingModel: 'Free',
    applicationType: 'Indie',
    platforms: ['Web'],
    githubUrl: '',
    license: '',
    reason: '',
  });

  const loadMy = () => {
    api.get('/submissions/my').then(({ data }) => setMySubmissions(data.items || [])).catch(() => {});
  };

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.items || [])).catch(() => {});
    loadMy();
  }, []);

  const togglePlatform = (p) => {
    setForm((f) => ({
      ...f,
      platforms: f.platforms.includes(p)
        ? f.platforms.filter((x) => x !== p)
        : [...f.platforms, p],
    }));
  };

  const toggleCategory = (id) => {
    setForm((f) => ({
      ...f,
      categoryIds: f.categoryIds.includes(id)
        ? f.categoryIds.filter((x) => x !== id)
        : [...f.categoryIds, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.categoryIds.length === 0) {
      toast('Select at least one category', 'error');
      return;
    }
    if (form.platforms.length === 0) {
      toast('Select at least one platform', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/submissions', form);
      toast('Application submitted for editorial review', 'success');
      setForm({
        name: '',
        tagline: '',
        officialWebsite: '',
        description: '',
        logo: '',
        categoryIds: [],
        pricingModel: 'Free',
        applicationType: 'Indie',
        platforms: ['Web'],
        githubUrl: '',
        license: '',
        reason: '',
      });
      loadMy();
    } catch (err) {
      toast(err.response?.data?.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2">
        <div className="border-b border-hairline pb-5 mb-6">
          <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
            Community Curation
          </span>
          <h1 className="font-editorial text-3xl font-semibold mt-1">Submit an Application</h1>
          <p className="text-sm text-secondary mt-2">
            We review every submission for quality, accurate pricing, and verified open-source licensing.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="surface-card p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono-meta uppercase text-muted mb-1">App Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="ui-input w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Official Website *</label>
              <input
                type="url"
                required
                placeholder="https://..."
                value={form.officialWebsite}
                onChange={(e) => setForm((f) => ({ ...f, officialWebsite: e.target.value }))}
                className="ui-input w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Short Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              placeholder="One-sentence summary of what it does"
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Description *</label>
            <textarea
              required
              minLength={20}
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Pricing Model *</label>
              <select
                value={form.pricingModel}
                onChange={(e) => setForm((f) => ({ ...f, pricingModel: e.target.value }))}
                className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
              >
                <option value="Free">Free</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Application Type</label>
              <select
                value={form.applicationType}
                onChange={(e) => setForm((f) => ({ ...f, applicationType: e.target.value }))}
                className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
              >
                <option value="Open Source">Open Source</option>
                <option value="Free">Free</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
                <option value="Indie">Indie</option>
                <option value="Experimental">Experimental</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono-meta uppercase text-muted mb-1">
                GitHub Repository (Optional)
              </label>
              <input
                type="url"
                placeholder="https://github.com/owner/repo"
                value={form.githubUrl}
                onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
                className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-meta uppercase text-muted mb-1">
                License (If Known)
              </label>
              <input
                placeholder="e.g. MIT, GPL-3.0, Proprietary"
                value={form.license}
                onChange={(e) => setForm((f) => ({ ...f, license: e.target.value }))}
                className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-2">Categories *</label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => {
                const active = form.categoryIds.includes(c._id);
                return (
                  <button
                    type="button"
                    key={c._id}
                    onClick={() => toggleCategory(c._id)}
                    className={`ui-chip px-3 py-1 text-xs border ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-hairline text-secondary'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-2">Platforms *</label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => {
                const active = form.platforms.includes(p);
                return (
                  <button
                    type="button"
                    key={p}
                    onClick={() => togglePlatform(p)}
                    className={`ui-chip px-3 py-1 text-xs border ${
                      active
                        ? 'border-[var(--text-primary)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'border-hairline text-secondary'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">
              Why should we feature this application? *
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="What makes it genuinely useful, well-crafted, or interesting?"
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn px-6 py-2.5 bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit for Review'}
          </button>
        </form>
      </div>

      <aside className="space-y-4">
        <div className="surface-card p-6">
          <h2 className="font-editorial text-xl font-semibold mb-3">Your Submissions</h2>
          {mySubmissions.length === 0 ? (
            <p className="text-sm text-muted">You haven&apos;t submitted any applications yet.</p>
          ) : (
            <ul className="space-y-3">
              {mySubmissions.map((s) => (
                <li key={s._id} className="border-b border-hairline pb-3 last:border-0 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{s.applicationData?.name}</span>
                    <span className="font-mono-meta text-[11px] uppercase px-2 py-0.5 bg-[var(--bg-subtle)] border border-hairline">
                      {s.status}
                    </span>
                  </div>
                  {s.moderationNotes && (
                    <p className="text-xs text-secondary mt-1">Note: {s.moderationNotes}</p>
                  )}
                  {s.approvedAppId?.slug && (
                    <Link
                      to={`/app/${s.approvedAppId.slug}`}
                      className="text-xs text-[var(--accent)] underline mt-1 inline-block"
                    >
                      View live listing &rarr;
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
