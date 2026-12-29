import { useEffect, useState } from 'react';
import {
  Search,
  Sparkles,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Plus,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';

function isValidHttpUrl(value) {
  if (!value || value === 'Not found') return false;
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

export function AiAssistantPage() {
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [stage, setStage] = useState('idle'); // idle | searching | candidates | researching | review
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [researchMeta, setResearchMeta] = useState(null);
  const [duplicateInfo, setDuplicateInfo] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    tagline: '',
    description: '',
    detailedDescription: '',
    website: '',
    github: '',
    logo: '',
    categoryIds: [],
    features: '',
    useCases: '',
    technologies: '',
    tags: '',
    openSource: true,
    license: '',
    published: true,
    featured: false,
  });

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.items || []))
      .catch(() => {});
  }, []);

  const populateFormFromResearch = (item) => {
    setResearchMeta({
      sources: item.sources || [],
      verified: Boolean(item.verified),
      verificationDetails: item.verificationDetails || {},
    });
    setDuplicateInfo(item.duplicate || null);
    setForm({
      name: item.name || '',
      tagline: item.tagline || '',
      description: item.description || '',
      detailedDescription: item.detailedDescription || '',
      website: item.website === 'Not found' ? '' : item.website || '',
      github: item.github === 'Not found' ? '' : item.github || '',
      logo: item.logo || '',
      categoryIds:
        item.categoryIds?.length > 0
          ? item.categoryIds
          : categories[0]?._id
          ? [categories[0]._id]
          : [],
      features: (item.features || []).join('\n'),
      useCases: (item.useCases || []).join(', '),
      technologies: (item.technologies || []).join(', '),
      tags: (item.tags || []).join(', '),
      openSource: Boolean(item.openSource),
      license: item.license === 'Not found' ? '' : item.license || '',
      published: true,
      featured: false,
    });
    setStage('review');
  };

  const runResearch = async (candidateObj = null) => {
    setStage('researching');
    setError('');
    try {
      const { data } = await api.post('/admin/ai/research', {
        query: query.trim(),
        ...(candidateObj ? { candidate: candidateObj } : {}),
      });
      setSelectedCandidate(candidateObj);
      populateFormFromResearch(data.item);
    } catch (err) {
      setError(err.response?.data?.message || 'AI research failed. You can still add manually.');
      setStage(candidates.length > 0 ? 'candidates' : 'idle');
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError('');
    setSuccessMsg('');
    setCandidates([]);
    setStage('searching');

    try {
      const { data } = await api.post('/admin/ai/search', { query: query.trim() });
      const list = data.candidates || [];
      if (list.length <= 1) {
        await runResearch(list[0] || null);
      } else {
        setCandidates(list);
        setStage('candidates');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed.');
      setStage('idle');
    }
  };

  const handleCancel = () => {
    setStage('idle');
    setCandidates([]);
    setSelectedCandidate(null);
    setResearchMeta(null);
    setDuplicateInfo(null);
    setError('');
  };

  const toggleCategory = (catId) => {
    setForm((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(catId)
        ? prev.categoryIds.filter((id) => id !== catId)
        : [...prev.categoryIds, catId],
    }));
  };

  const handleAddToDirectory = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (form.name.trim().length < 2) return setError('Application name is required.');
    if (form.tagline.trim().length < 5) return setError('Short description must be at least 5 characters.');
    if (form.description.trim().length < 15) return setError('Detailed description must be at least 15 characters.');
    if (!isValidHttpUrl(form.website.trim())) {
      return setError('Valid Official Website URL (http:// or https://) is required.');
    }
    if (form.github.trim() && !isValidHttpUrl(form.github.trim())) {
      return setError('GitHub URL must be a valid http(s) URL.');
    }
    if (form.logo.trim() && !isValidHttpUrl(form.logo.trim())) {
      return setError('Logo URL must be a valid http(s) URL.');
    }
    if (form.categoryIds.length === 0) return setError('Select at least one category.');

    const techList = splitList(form.technologies);
    const payload = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      detailedDescription: form.detailedDescription.trim(),
      officialWebsite: form.website.trim(),
      githubUrl: form.github.trim(),
      logo: form.logo.trim(),
      categoryIds: form.categoryIds,
      pricingModel: 'Free',
      applicationType: form.openSource ? 'Open Source' : 'Free',
      isOpenSource: form.openSource,
      license: form.license.trim(),
      platforms: ['Web'],
      tags: splitList(form.tags).map((t) => t.toLowerCase()),
      published: form.published,
      featured: form.featured,
      techStack: {
        languages: techList,
        primaryLanguage: techList[0] || '',
        usesRust: techList.some((t) => t.toLowerCase() === 'rust'),
        isPrimaryRust: techList[0]?.toLowerCase() === 'rust',
      },
      editorial: {
        advantages: splitList(form.features),
        bestSuitedFor: splitList(form.useCases),
      },
    };

    setSaving(true);
    try {
      await api.post('/apps', payload);
      setSuccessMsg(`"${form.name.trim()}" was added to the directory.`);
      handleCancel();
      setQuery('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add application.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[var(--accent)]" />
          AI Application Assistant
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Enter an application name to research verified details, review/edit fields, and add to
          the directory. Nothing is saved without your approval.
        </p>
      </div>

      <form onSubmit={handleSearch} className="admin-card p-4 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter application name (e.g. RustDesk, Obsidian, Zed)..."
            className="admin-input pl-9"
          />
        </div>
        <button
          type="submit"
          disabled={stage === 'searching' || stage === 'researching' || !query.trim()}
          className="admin-btn admin-btn-accent shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          {stage === 'searching'
            ? 'Searching...'
            : stage === 'researching'
            ? 'Researching...'
            : 'Search Application'}
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-lg bg-[var(--danger-bg)] text-[var(--danger-text)] text-xs">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-lg bg-[var(--oss-bg)] text-[var(--oss-text)] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {(stage === 'searching' || stage === 'researching') && (
        <div className="admin-card p-8 text-center space-y-2">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[var(--accent)]" />
          <p className="text-xs text-[var(--text-secondary)]">
            {stage === 'searching'
              ? 'Searching repositories and official sources...'
              : 'Extracting and validating structured application metadata...'}
          </p>
        </div>
      )}

      {stage === 'candidates' && candidates.length > 0 && (
        <div className="admin-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Select Matching Application</h2>
            <button type="button" onClick={handleCancel} className="text-xs text-[var(--text-muted)]">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {candidates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => runResearch(c)}
                className="text-left p-3 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--text-primary)] bg-[var(--bg-canvas)] transition-colors flex items-start gap-3"
              >
                {c.logo ? (
                  <img src={c.logo} alt={c.name} className="w-9 h-9 rounded object-cover shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded bg-[var(--bg-subtle)] flex items-center justify-center text-xs font-semibold shrink-0">
                    {c.name?.[0]}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{c.fullName || c.name}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 mt-0.5">
                    {c.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5 text-[10px] text-[var(--text-muted)]">
                    <span>{c.source}</span>
                    {c.stars > 0 && <span>★ {c.stars.toLocaleString()}</span>}
                    {c.language && <span>{c.language}</span>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {stage === 'review' && (
        <form onSubmit={handleAddToDirectory} className="admin-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">Review & Edit Structured Result</h2>
              {researchMeta?.verified ? (
                <span className="admin-badge bg-[var(--oss-bg)] text-[var(--oss-text)]">
                  <CheckCircle2 className="w-3 h-3" /> Verified Sources
                </span>
              ) : (
                <span className="admin-badge">Unverified Summary</span>
              )}
              {researchMeta?.verificationDetails?.aiEnhanced && (
                <span className="admin-badge">
                  AI: {researchMeta.verificationDetails.provider}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runResearch(selectedCandidate)}
                className="admin-btn admin-btn-secondary"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Regenerate
              </button>
              <button type="button" onClick={handleCancel} className="admin-btn admin-btn-secondary">
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          </div>

          {duplicateInfo?.exists && (
            <div className="p-3 rounded-lg bg-[var(--danger-bg)] text-[var(--danger-text)] text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Potential duplicate detected: <strong>{duplicateInfo.existingApp?.name}</strong>{' '}
                already exists in the directory.
              </span>
            </div>
          )}

          {researchMeta?.sources?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">Sources:</span>
              {researchMeta.sources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:underline"
                >
                  {src.label} <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}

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
                Short Description *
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
              Detailed Summary *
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
                Official Website *
              </label>
              <input
                type="url"
                required
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://..."
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={form.github}
                onChange={(e) => setForm({ ...form, github: e.target.value })}
                placeholder="https://github.com/..."
                className="admin-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Logo URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={form.logo}
                  onChange={(e) => setForm({ ...form, logo: e.target.value })}
                  className="admin-input"
                />
                {isValidHttpUrl(form.logo) && (
                  <img
                    src={form.logo}
                    alt="Logo"
                    className="w-8 h-8 rounded border border-[var(--border-hairline)] object-cover shrink-0"
                  />
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Category *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const selected = form.categoryIds.includes(cat._id);
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => toggleCategory(cat._id)}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Key Features (one per line)
              </label>
              <textarea
                rows={3}
                value={form.features}
                onChange={(e) => setForm({ ...form, features: e.target.value })}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                License
              </label>
              <input
                type="text"
                value={form.license}
                onChange={(e) => setForm({ ...form, license: e.target.value })}
                placeholder="e.g. MIT, Apache-2.0"
                className="admin-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.openSource}
                onChange={(e) => setForm({ ...form, openSource: e.target.checked })}
              />
              Open-source
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Publish immediately
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              Mark as Featured
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : 'Add to Directory'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
