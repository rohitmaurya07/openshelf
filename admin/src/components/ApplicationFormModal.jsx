import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const PLATFORMS = ['Web', 'Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Docker', 'Self-Hosted', 'CLI'];
const PRICING_MODELS = ['Free', 'Freemium', 'Paid', 'Free Trial', 'Donation Supported'];
const APP_TYPES = ['Open Source', 'Free', 'Freemium', 'Paid', 'Experimental', 'Indie'];

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function splitList(text) {
  return String(text || '')
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildInitialState(app, categories) {
  if (!app) {
    return {
      name: '',
      tagline: '',
      description: '',
      detailedDescription: '',
      logo: '',
      officialWebsite: '',
      githubUrl: '',
      categoryIds: categories[0]?._id ? [categories[0]._id] : [],
      pricingModel: 'Free',
      applicationType: 'Open Source',
      platforms: ['Web'],
      license: '',
      keyFeatures: '',
      useCases: '',
      technologies: '',
      tags: '',
      featured: false,
      published: true,
    };
  }

  const techs = [
    ...(app.techStack?.languages || []),
    ...(app.techStack?.frameworks || []),
    ...(app.techStack?.databases || []),
  ];

  return {
    name: app.name || '',
    tagline: app.tagline || '',
    description: app.description || '',
    detailedDescription: app.detailedDescription || '',
    logo: app.logo || '',
    officialWebsite: app.officialWebsite || '',
    githubUrl: app.githubUrl || '',
    categoryIds: (app.categoryIds || []).map((c) => (typeof c === 'string' ? c : c._id)),
    pricingModel: app.pricingModel || 'Free',
    applicationType: app.applicationType || 'Open Source',
    platforms: app.platforms?.length ? app.platforms : ['Web'],
    license: app.license || '',
    keyFeatures: (app.editorial?.advantages || []).join('\n'),
    useCases: (app.editorial?.bestSuitedFor || []).join(', '),
    technologies: Array.from(new Set(techs)).join(', '),
    tags: (app.tags || []).join(', '),
    featured: Boolean(app.featured),
    published: app.published !== false,
  };
}

export function ApplicationFormModal({ isOpen, initialApp, categories, onClose, onSave }) {
  const [form, setForm] = useState(() => buildInitialState(initialApp, categories));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(initialApp, categories));
      setError('');
    }
  }, [isOpen, initialApp, categories]);

  if (!isOpen) return null;

  const toggleItem = (field, value) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((v) => v !== value) : [...prev[field], value],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) return setError('Application name must be at least 2 characters.');
    if (form.tagline.trim().length < 5) return setError('Short intro must be at least 5 characters.');
    if (form.description.trim().length < 15) return setError('Description must be at least 15 characters.');
    if (!form.officialWebsite.trim() || !isValidHttpUrl(form.officialWebsite.trim())) {
      return setError('Please enter a valid Official Website URL (http:// or https://).');
    }
    if (form.logo.trim() && !isValidHttpUrl(form.logo.trim())) {
      return setError('Logo URL must start with http:// or https://.');
    }
    if (form.githubUrl.trim() && !isValidHttpUrl(form.githubUrl.trim())) {
      return setError('GitHub URL must start with http:// or https://.');
    }
    if (form.categoryIds.length === 0) return setError('Select at least one category.');
    if (form.platforms.length === 0) return setError('Select at least one platform.');

    const techList = splitList(form.technologies);
    const payload = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      detailedDescription: form.detailedDescription.trim(),
      logo: form.logo.trim(),
      officialWebsite: form.officialWebsite.trim(),
      githubUrl: form.githubUrl.trim(),
      categoryIds: form.categoryIds,
      pricingModel: form.pricingModel,
      applicationType: form.applicationType,
      isOpenSource: form.applicationType === 'Open Source' || Boolean(form.githubUrl.trim()),
      license: form.license.trim(),
      platforms: form.platforms,
      tags: splitList(form.tags).map((t) => t.toLowerCase()),
      featured: form.featured,
      published: form.published,
      techStack: {
        languages: techList,
        primaryLanguage: techList[0] || '',
        usesRust: techList.some((t) => t.toLowerCase() === 'rust'),
        isPrimaryRust: techList[0]?.toLowerCase() === 'rust',
      },
      editorial: {
        ...(initialApp?.editorial || {}),
        advantages: splitList(form.keyFeatures),
        bestSuitedFor: splitList(form.useCases),
      },
    };

    setSaving(true);
    try {
      await onSave(payload, initialApp?._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save application.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="admin-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="text-base font-semibold">
              {initialApp ? `Edit ${initialApp.name}` : 'Add New Application'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Changes save directly to the database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[var(--danger-bg)] text-[var(--danger-text)] text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Application Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Short Intro / Tagline *
              </label>
              <input
                type="text"
                required
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="admin-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Website URL *
              </label>
              <input
                type="url"
                required
                value={form.officialWebsite}
                onChange={(e) => setForm({ ...form, officialWebsite: e.target.value })}
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                GitHub URL
              </label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Logo URL
              </label>
              <input
                type="url"
                value={form.logo}
                onChange={(e) => setForm({ ...form, logo: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Categories *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const selected = form.categoryIds.includes(cat._id);
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => toggleItem('categoryIds', cat._id)}
                    className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                      selected
                        ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] border-[var(--text-primary)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Pricing Model
              </label>
              <select
                value={form.pricingModel}
                onChange={(e) => setForm({ ...form, pricingModel: e.target.value })}
                className="admin-input"
              >
                {PRICING_MODELS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Application Type
              </label>
              <select
                value={form.applicationType}
                onChange={(e) => setForm({ ...form, applicationType: e.target.value })}
                className="admin-input"
              >
                {APP_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                License
              </label>
              <input
                type="text"
                value={form.license}
                onChange={(e) => setForm({ ...form, license: e.target.value })}
                placeholder="e.g. MIT, GPL-3.0"
                className="admin-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Platforms *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => {
                const selected = form.platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => toggleItem('platforms', p)}
                    className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                      selected
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Key Features (one per line)
              </label>
              <textarea
                rows={3}
                value={form.keyFeatures}
                onChange={(e) => setForm({ ...form, keyFeatures: e.target.value })}
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Main Use Cases (comma-separated)
              </label>
              <textarea
                rows={3}
                value={form.useCases}
                onChange={(e) => setForm({ ...form, useCases: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Technologies (comma-separated)
              </label>
              <input
                type="text"
                value={form.technologies}
                onChange={(e) => setForm({ ...form, technologies: e.target.value })}
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Published
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              Featured
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <button type="button" onClick={onClose} className="admin-btn admin-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
              {saving ? 'Saving...' : initialApp ? 'Save Changes' : 'Save & Publish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
