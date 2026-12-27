import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { BRAND } from '../../config/brand.js';

export function EditorialInfoPage({ title, section }) {
  useDocumentTitle(title);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
        {BRAND.name} Editorial
      </span>
      <h1 className="font-editorial text-4xl font-semibold mt-2 mb-6">{title}</h1>

      <div className="surface-card p-8 space-y-4 text-secondary leading-relaxed text-sm sm:text-base">
        {section === 'about' && (
          <>
            <p>
              <strong>{BRAND.name}</strong> is an editorial software discovery marketplace built around a simple
              premise: quality over quantity.
            </p>
            <p>
              Every listing separates pricing from licensing. An application is only marked Open Source when its
              repository license is verified. We never fabricate star counts, pricing, or download metrics.
            </p>
          </>
        )}
        {section === 'privacy' && (
          <p>
            We collect only the account information you explicitly provide (name, username, email) and your
            voluntary bookmarks, upvotes, reviews, and collections. Authentication uses HttpOnly cookies.
          </p>
        )}
        {section === 'terms' && (
          <p>
            Community submissions and reviews must represent genuine software and honest experiences. Editorial
            decisions and verification badges remain independent of upvotes or ratings.
          </p>
        )}
      </div>
    </div>
  );
}
