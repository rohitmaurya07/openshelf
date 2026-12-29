import { useEffect, useMemo, useState } from 'react';
import { X, Check, Sparkles } from 'lucide-react';

function normalizeVal(val) {
  if (Array.isArray(val)) return val.join(', ');
  return String(val || '').trim();
}

export function AiCompareModal({ isOpen, existingApp, aiData, onClose, onApply }) {
  const [selectedFields, setSelectedFields] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const rows = useMemo(() => {
    if (!existingApp || !aiData) return [];

    const existingTechs = Array.from(
      new Set([
        ...(existingApp.techStack?.languages || []),
        ...(existingApp.techStack?.frameworks || []),
        ...(existingApp.techStack?.databases || []),
      ])
    );

    const candidateRows = [
      {
        key: 'tagline',
        label: 'Short Description',
        oldVal: existingApp.tagline || '',
        newVal: aiData.tagline || '',
      },
      {
        key: 'description',
        label: 'Description',
        oldVal: existingApp.description || '',
        newVal: aiData.description || '',
      },
      {
        key: 'officialWebsite',
        label: 'Official Website',
        oldVal: existingApp.officialWebsite || '',
        newVal: aiData.website && aiData.website !== 'Not found' ? aiData.website : '',
      },
      {
        key: 'githubUrl',
        label: 'GitHub Repository',
        oldVal: existingApp.githubUrl || '',
        newVal: aiData.github && aiData.github !== 'Not found' ? aiData.github : '',
      },
      {
        key: 'logo',
        label: 'Logo URL',
        oldVal: existingApp.logo || '',
        newVal: aiData.logo || '',
      },
      {
        key: 'license',
        label: 'License',
        oldVal: existingApp.license || '',
        newVal: aiData.license && aiData.license !== 'Not found' ? aiData.license : '',
      },
      {
        key: 'features',
        label: 'Key Features',
        oldVal: existingApp.editorial?.advantages || [],
        newVal: aiData.features || [],
      },
      {
        key: 'useCases',
        label: 'Main Use Cases',
        oldVal: existingApp.editorial?.bestSuitedFor || [],
        newVal: aiData.useCases || [],
      },
      {
        key: 'technologies',
        label: 'Technologies',
        oldVal: existingTechs,
        newVal: aiData.technologies || [],
      },
      {
        key: 'tags',
        label: 'Tags',
        oldVal: existingApp.tags || [],
        newVal: aiData.tags || [],
      },
    ];

    return candidateRows.map((r) => ({
      ...r,
      changed:
        normalizeVal(r.newVal) !== '' &&
        normalizeVal(r.oldVal).toLowerCase() !== normalizeVal(r.newVal).toLowerCase(),
    }));
  }, [existingApp, aiData]);

  useEffect(() => {
    if (isOpen) {
      const defaults = {};
      rows.forEach((r) => {
        if (r.changed) defaults[r.key] = true;
      });
      setSelectedFields(defaults);
      setError('');
    }
  }, [isOpen, rows]);

  if (!isOpen || !existingApp || !aiData) return null;

  const toggleField = (key) => {
    setSelectedFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveApproved = async () => {
    const patch = {};
    const editorialPatch = { ...(existingApp.editorial || {}) };
    let editorialChanged = false;

    for (const row of rows) {
      if (!selectedFields[row.key] || !row.changed) continue;
      if (row.key === 'features') {
        editorialPatch.advantages = row.newVal;
        editorialChanged = true;
      } else if (row.key === 'useCases') {
        editorialPatch.bestSuitedFor = row.newVal;
        editorialChanged = true;
      } else if (row.key === 'technologies') {
        patch.techStack = {
          ...(existingApp.techStack || {}),
          languages: row.newVal,
          primaryLanguage: row.newVal[0] || '',
          usesRust: row.newVal.some((t) => t.toLowerCase() === 'rust'),
          isPrimaryRust: row.newVal[0]?.toLowerCase() === 'rust',
        };
      } else {
        patch[row.key] = row.newVal;
      }
    }

    if (editorialChanged) {
      patch.editorial = editorialPatch;
    }

    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onApply(existingApp._id, patch);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply approved updates.');
    } finally {
      setSaving(false);
    }
  };

  const changedCount = rows.filter((r) => r.changed).length;
  const approvedCount = rows.filter((r) => r.changed && selectedFields[r.key]).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="admin-card w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-base font-semibold">Compare AI Updates for {existingApp.name}</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {changedCount} changed fields detected. Select which updates to apply.
              </p>
            </div>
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

        <div className="space-y-3">
          {rows.map((row) => (
            <div
              key={row.key}
              className={`p-3 rounded-lg border ${
                row.changed
                  ? 'border-[var(--accent)]/40 bg-[var(--bg-canvas)]'
                  : 'border-[var(--border-hairline)] opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold">{row.label}</span>
                {row.changed ? (
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedFields[row.key])}
                      onChange={() => toggleField(row.key)}
                    />
                    Accept update
                  </label>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">No change</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  <p className="text-[10px] uppercase text-[var(--text-muted)] mb-1">Current</p>
                  <p className="text-[var(--text-secondary)] break-words">
                    {normalizeVal(row.oldVal) || '—'}
                  </p>
                </div>
                <div className="p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  <p className="text-[10px] uppercase text-[var(--accent)] mb-1">AI Researched</p>
                  <p className="text-[var(--text-primary)] break-words">
                    {normalizeVal(row.newVal) || 'Not found'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
          <span className="text-xs text-[var(--text-muted)]">
            {approvedCount} of {changedCount} updates selected
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="admin-btn admin-btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveApproved}
              disabled={saving}
              className="admin-btn admin-btn-primary"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Applying...' : 'Save Approved Updates'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
