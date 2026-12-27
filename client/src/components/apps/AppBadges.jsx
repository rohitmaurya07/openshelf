import { ShieldCheck, Sparkles, Award } from 'lucide-react';

export function AppBadges({ app }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {app.editorPick && (
        <span className="ui-chip inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-mono-meta bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/20">
          <Award className="w-3 h-3" />
          Editor&apos;s Pick
        </span>
      )}

      {app.hiddenGem && (
        <span className="ui-chip inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-mono-meta bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-hairline">
          <Sparkles className="w-3 h-3 text-[var(--accent)]" />
          Hidden Gem
        </span>
      )}

      {app.isOpenSource && (
        <span
          className={`ui-chip inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-mono-meta border ${
            app.licenseVerified
              ? 'bg-[var(--oss-bg)] text-[var(--oss-text)] border-[var(--oss-border)]'
              : 'bg-[var(--bg-subtle)] text-secondary border-hairline'
          }`}
        >
          <ShieldCheck className="w-3 h-3" />
          {app.licenseVerified ? app.license || 'Open Source' : 'License not verified'}
        </span>
      )}

      <span className="ui-chip px-2.5 py-0.5 text-[11px] font-mono-meta bg-[var(--bg-subtle)] text-secondary border border-hairline">
        {app.pricingModel}
      </span>

      {app.maturity === 'alpha' && (
        <span className="ui-chip px-2.5 py-0.5 text-[11px] font-mono-meta bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
          Alpha
        </span>
      )}

      {app.techStack?.isPrimaryRust && (
        <span className="ui-chip px-2.5 py-0.5 text-[11px] font-mono-meta bg-orange-500/10 text-orange-700 dark:text-orange-400 border border-orange-500/20">
          Rust
        </span>
      )}
    </div>
  );
}
