import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Download,
  Github,
  ArrowBigUp,
  Bookmark,
  Share2,
  Flag,
  Star,
  GitFork,
  ShieldCheck,
  Clock,
  GitCompare,
  Check,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCompare } from '../../context/CompareContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppLogo } from '../../components/common/AppLogo.jsx';
import { AppBadges } from '../../components/apps/AppBadges.jsx';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function AppDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const { slugs, toggleCompare } = useCompare();
  const navigate = useNavigate();

  const [app, setApp] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [upvoted, setUpvoted] = useState(false);
  const [upvoteCount, setUpvoteCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', content: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Outdated pricing or license');
  const [reportDesc, setReportDesc] = useState('');

  useDocumentTitle(app?.name || 'Application', app?.tagline);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/apps/${slug}`)
      .then(async ({ data }) => {
        if (!active) return;
        const item = data.item;
        setApp(item);
        setUpvoted(Boolean(item.isUpvoted));
        setUpvoteCount(item.upvoteCount || 0);
        setBookmarked(Boolean(item.isBookmarked));

        const [simRes, revRes] = await Promise.all([
          api.get(`/apps/${item._id}/similar`),
          api.get(`/apps/${item._id}/reviews`),
        ]);
        if (!active) return;
        setSimilar(simRes.data.items || []);
        setReviews(revRes.data.items || []);
      })
      .catch(() => {
        if (active) setApp(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleUpvote = async () => {
    if (!user) {
      toast('Sign in to upvote applications', 'info');
      navigate('/login');
      return;
    }
    const { data } = await api.post(`/apps/${app._id}/upvote`);
    setUpvoted(data.upvoted);
    setUpvoteCount(data.upvoteCount);
  };

  const handleBookmark = async () => {
    if (!user) {
      toast('Sign in to bookmark applications', 'info');
      navigate('/login');
      return;
    }
    const { data } = await api.post(`/apps/${app._id}/bookmark`);
    setBookmarked(data.bookmarked);
    toast(data.bookmarked ? 'Saved to your shelf' : 'Removed from saved', 'success');
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Link copied to clipboard', 'success');
    } catch {
      toast('Copy the URL from your address bar', 'info');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/apps/${app._id}/reviews`, reviewForm);
      setReviews((prev) => [data.item, ...prev]);
      setReviewForm({ rating: 5, title: '', content: '' });
      toast('Review published', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/reports', {
        targetType: 'application',
        targetId: app._id,
        reason: reportReason,
        description: reportDesc,
      });
      setReportOpen(false);
      setReportDesc('');
      toast('Report submitted for editorial review', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Could not submit report', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-sm text-secondary">
        Loading application dossier...
      </div>
    );
  }

  if (!app) {
    return (
      <EmptyState
        title="Application not found"
        description="This listing may have been removed or unpublished."
        action={<Link to="/discover" className="text-sm text-[var(--accent)] underline">Browse catalog</Link>}
      />
    );
  }

  const isCompared = slugs.includes(app.slug);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      {/* Header Overview */}
      <div className="surface-card p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-5">
            <AppLogo name={app.name} logo={app.logo} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-meta text-muted mb-1">
                {app.categoryIds?.map((c) => (
                  <Link key={c._id} to={`/category/${c.slug}`} className="hover:text-[var(--accent)]">
                    {c.name}
                  </Link>
                ))}
                {app.publisherName && <span>&middot; {app.publisherName}</span>}
              </div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">{app.name}</h1>
              <p className="text-secondary text-base sm:text-lg mt-2 max-w-2xl">{app.tagline}</p>
              <div className="mt-4">
                <AppBadges app={app} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={app.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-btn inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)]"
            >
              Visit Website <ExternalLink className="w-4 h-4" />
            </a>
            {app.downloadUrl && (
              <a
                href={app.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ui-btn inline-flex items-center gap-1.5 px-4 py-2.5 border border-hairline bg-[var(--bg-canvas)] text-sm hover:bg-[var(--bg-subtle)]"
              >
                <Download className="w-4 h-4" /> Download
              </a>
            )}
          </div>
        </div>

        {/* Engagement Bar */}
        <div className="mt-6 pt-5 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleUpvote}
              className={`ui-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border ${
                upvoted
                  ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-hairline hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <ArrowBigUp className={`w-4 h-4 ${upvoted ? 'fill-current' : ''}`} />
              Upvote <span className="font-mono-meta">({upvoteCount})</span>
            </button>

            <button
              onClick={handleBookmark}
              className={`ui-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border ${
                bookmarked
                  ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-hairline hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
              {bookmarked ? 'Saved' : 'Save'}
            </button>

            <button
              onClick={() => toggleCompare(app.slug)}
              className="ui-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-hairline hover:bg-[var(--bg-subtle)]"
            >
              <GitCompare className="w-4 h-4" />
              {isCompared ? 'In Comparison' : 'Compare'}
            </button>

            <button
              onClick={handleShare}
              className="ui-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-hairline hover:bg-[var(--bg-subtle)]"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-meta text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Last verified:{' '}
              {app.lastVerifiedAt ? new Date(app.lastVerifiedAt).toLocaleDateString() : 'Pending'}
            </span>
            <button
              onClick={() => setReportOpen((v) => !v)}
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
            >
              <Flag className="w-3.5 h-3.5" /> Report issue
            </button>
          </div>
        </div>

        {reportOpen && (
          <form onSubmit={handleSubmitReport} className="mt-4 p-4 bg-[var(--bg-subtle)] border border-hairline space-y-3">
            <div className="text-sm font-medium">Report incorrect or outdated information</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="px-3 py-2 border border-hairline bg-[var(--bg-surface)] text-sm"
              >
                <option>Outdated pricing or license</option>
                <option>Broken link or discontinued app</option>
                <option>Incorrect platform support</option>
                <option>Other inaccuracy</option>
              </select>
              <input
                type="text"
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Additional details (optional)"
                className="px-3 py-2 border border-hairline bg-[var(--bg-surface)] text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-1.5 text-xs bg-[var(--text-primary)] text-[var(--bg-canvas)]">
                Submit Report
              </button>
              <button type="button" onClick={() => setReportOpen(false)} className="px-3 py-1.5 text-xs text-secondary">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Main Content + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="surface-card p-6 md:p-8">
            <h2 className="font-editorial text-2xl font-semibold mb-3">Overview</h2>
            <p className="text-secondary leading-relaxed whitespace-pre-line">
              {app.detailedDescription || app.description}
            </p>

            {app.screenshots?.length > 0 && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {app.screenshots.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`${app.name} screenshot ${i + 1}`}
                    className="ui-media w-full h-48 object-cover border border-hairline"
                    loading="lazy"
                  />
                ))}
              </div>
            )}
          </section>

          {/* Editorial Insights */}
          {(app.editorial?.whyRecommend || app.editorial?.advantages?.length > 0) && (
            <section className="surface-card p-6 md:p-8 space-y-6">
              <div>
                <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
                  Editorial Assessment
                </span>
                <h2 className="font-editorial text-2xl font-semibold mt-1">Why we recommend it</h2>
                {app.editorial.whyRecommend && (
                  <p className="text-secondary mt-2 leading-relaxed">{app.editorial.whyRecommend}</p>
                )}
                {app.editorial.whatInteresting && (
                  <p className="text-sm text-secondary mt-3 bg-[var(--bg-subtle)] p-3 border-l-2 border-[var(--accent)]">
                    <strong>What makes it interesting:</strong> {app.editorial.whatInteresting}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {app.editorial.advantages?.length > 0 && (
                  <div>
                    <h3 className="font-mono-meta text-xs uppercase tracking-wider text-muted mb-2">
                      Main Advantages
                    </h3>
                    <ul className="space-y-1.5 text-sm text-secondary">
                      {app.editorial.advantages.map((adv, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[var(--oss-text)] shrink-0 mt-0.5" />
                          <span>{adv}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {app.editorial.limitations?.length > 0 && (
                  <div>
                    <h3 className="font-mono-meta text-xs uppercase tracking-wider text-muted mb-2">
                      Limitations
                    </h3>
                    <ul className="space-y-1.5 text-sm text-secondary list-disc pl-4">
                      {app.editorial.limitations.map((lim, idx) => (
                        <li key={idx}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {(app.editorial.bestSuitedFor?.length > 0 || app.editorial.alternatives?.length > 0) && (
                <div className="pt-4 border-t border-hairline grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {app.editorial.bestSuitedFor?.length > 0 && (
                    <div>
                      <span className="font-mono-meta text-xs uppercase text-muted block mb-1">
                        Best Suited For
                      </span>
                      <span>{app.editorial.bestSuitedFor.join(', ')}</span>
                    </div>
                  )}
                  {app.editorial.alternatives?.length > 0 && (
                    <div>
                      <span className="font-mono-meta text-xs uppercase text-muted block mb-1">
                        Notable Alternatives
                      </span>
                      <span>{app.editorial.alternatives.join(', ')}</span>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Reviews */}
          <section className="surface-card p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold">
                Community Reviews ({reviews.length})
              </h2>
              {app.averageRating > 0 && (
                <span className="font-mono-meta text-sm">
                  Avg {app.averageRating} / 5
                </span>
              )}
            </div>

            {user ? (
              <form onSubmit={handleSubmitReview} className="p-4 bg-[var(--bg-subtle)] border border-hairline space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Write a review</span>
                  <select
                    aria-label="Rating"
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                    className="px-2.5 py-1 border border-hairline bg-[var(--bg-surface)] text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Summary headline"
                  className="w-full px-3 py-2 border border-hairline bg-[var(--bg-surface)] text-sm"
                />
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reviewForm.content}
                  onChange={(e) => setReviewForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Share your honest experience, strengths, and trade-offs..."
                  className="w-full px-3 py-2 border border-hairline bg-[var(--bg-surface)] text-sm"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 text-sm bg-[var(--text-primary)] text-[var(--bg-canvas)] disabled:opacity-50"
                >
                  {submittingReview ? 'Publishing...' : 'Publish Review'}
                </button>
              </form>
            ) : (
              <p className="text-sm text-secondary">
                <Link to="/login" className="text-[var(--accent)] underline">Sign in</Link> to share a review.
              </p>
            )}

            <div className="divide-y divide-[var(--border-hairline)]">
              {reviews.map((rev) => (
                <div key={rev._id} className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-sm">{rev.title}</div>
                    <span className="font-mono-meta text-xs text-[var(--accent)]">
                      {rev.rating} / 5
                    </span>
                  </div>
                  <p className="text-sm text-secondary mt-1.5">{rev.content}</p>
                  <div className="mt-2 text-xs text-muted font-mono-meta">
                    by @{rev.user?.username || 'member'} &middot;{' '}
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Technical & Metadata Sidebar */}
        <aside className="space-y-6">
          <div className="surface-card p-6 space-y-4">
            <h3 className="font-mono-meta text-xs uppercase tracking-wider text-muted">
              Technical Specifications
            </h3>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Pricing</dt>
                <dd className="font-medium">{app.pricingModel}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Type</dt>
                <dd className="font-medium">{app.applicationType}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Hosting</dt>
                <dd className="font-medium">{app.hostingModel || 'Not available'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">License</dt>
                <dd className="font-mono-meta text-xs">
                  {app.isOpenSource
                    ? app.licenseVerified
                      ? app.license
                      : 'License not verified'
                    : app.license || 'Proprietary'}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-hairline">
              <span className="font-mono-meta text-xs uppercase text-muted block mb-2">
                Supported Platforms
              </span>
              <div className="flex flex-wrap gap-1.5">
                {app.platforms?.map((p) => (
                  <span key={p} className="ui-chip px-2.5 py-0.5 text-xs bg-[var(--bg-subtle)] border border-hairline">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            {app.tags?.length > 0 && (
              <div className="pt-3 border-t border-hairline">
                <span className="font-mono-meta text-xs uppercase text-muted block mb-2">Tags</span>
                <div className="flex flex-wrap gap-1.5">
                  {app.tags.map((t) => (
                    <Link
                      key={t}
                      to={`/discover?q=${encodeURIComponent(t)}`}
                      className="ui-chip px-2.5 py-0.5 text-xs font-mono-meta text-secondary border border-hairline hover:border-[var(--text-primary)]"
                    >
                      #{t}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {app.techStack &&
            (app.techStack.languages?.length > 0 ||
              app.techStack.frameworks?.length > 0 ||
              app.techStack.databases?.length > 0) && (
              <div className="surface-card p-6 space-y-3">
                <h3 className="font-mono-meta text-xs uppercase tracking-wider text-muted">
                  Verified Tech Stack
                </h3>
                {app.techStack.languages?.length > 0 && (
                  <div>
                    <span className="text-xs text-muted block mb-1">Languages</span>
                    <div className="flex flex-wrap gap-1.5">
                      {app.techStack.languages.map((lang) => (
                        <span
                          key={lang}
                          className="px-2 py-0.5 text-xs font-mono-meta bg-[var(--bg-subtle)] border border-hairline"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {app.techStack.frameworks?.length > 0 && (
                  <div>
                    <span className="text-xs text-muted block mb-1">Frameworks &amp; Runtimes</span>
                    <div className="flex flex-wrap gap-1.5">
                      {app.techStack.frameworks.map((fw) => (
                        <span
                          key={fw}
                          className="px-2 py-0.5 text-xs font-mono-meta bg-[var(--bg-subtle)] border border-hairline"
                        >
                          {fw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {app.techStack.databases?.length > 0 && (
                  <div>
                    <span className="text-xs text-muted block mb-1">Databases</span>
                    <div className="flex flex-wrap gap-1.5">
                      {app.techStack.databases.map((db) => (
                        <span
                          key={db}
                          className="px-2 py-0.5 text-xs font-mono-meta bg-[var(--bg-subtle)] border border-hairline"
                        >
                          {db}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

          {app.githubUrl && (
            <div className="surface-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-mono-meta text-xs uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <Github className="w-4 h-4" /> Repository
                </h3>
                {app.licenseVerified && (
                  <ShieldCheck className="w-4 h-4 text-[var(--oss-text)]" />
                )}
              </div>

              <a
                href={app.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-mono-meta text-[var(--accent)] hover:underline break-all block"
              >
                {app.repositoryOwner && app.repositoryName
                  ? `${app.repositoryOwner}/${app.repositoryName}`
                  : app.githubUrl}
              </a>

              {app.githubMetadata ? (
                <div className="grid grid-cols-2 gap-3 text-xs font-mono-meta pt-2">
                  <div className="p-2.5 bg-[var(--bg-subtle)] border border-hairline">
                    <span className="text-muted block">Stars</span>
                    <span className="text-sm font-medium inline-flex items-center gap-1 mt-0.5">
                      <Star className="w-3.5 h-3.5" />
                      {app.githubMetadata.stars?.toLocaleString() ?? 'N/A'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-[var(--bg-subtle)] border border-hairline">
                    <span className="text-muted block">Forks</span>
                    <span className="text-sm font-medium inline-flex items-center gap-1 mt-0.5">
                      <GitFork className="w-3.5 h-3.5" />
                      {app.githubMetadata.forks?.toLocaleString() ?? 'N/A'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-[var(--bg-subtle)] border border-hairline">
                    <span className="text-muted block">Language</span>
                    <span className="text-sm font-medium mt-0.5 block">
                      {app.githubMetadata.language || 'N/A'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-[var(--bg-subtle)] border border-hairline">
                    <span className="text-muted block">Last Push</span>
                    <span className="text-sm font-medium mt-0.5 block">
                      {app.githubMetadata.pushedAt
                        ? new Date(app.githubMetadata.pushedAt).toLocaleDateString()
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Live GitHub statistics will appear after repository sync.
                </p>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Similar Applications */}
      {similar.length > 0 && (
        <section className="mt-14 pt-10 border-t border-hairline">
          <h2 className="font-editorial text-2xl font-semibold mb-6">Similar Applications</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {similar.map((s) => (
              <AppCard key={s._id} app={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
