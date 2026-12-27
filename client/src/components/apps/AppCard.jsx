import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowBigUp, Bookmark, Star, GitCompare } from 'lucide-react';
import { AppLogo } from '../common/AppLogo.jsx';
import { AppBadges } from './AppBadges.jsx';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCompare } from '../../context/CompareContext.jsx';

export function AppCard({ app, variant = 'default' }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { slugs, toggleCompare } = useCompare();
  const navigate = useNavigate();

  const [upvoted, setUpvoted] = useState(Boolean(app.isUpvoted));
  const [upvoteCount, setUpvoteCount] = useState(app.upvoteCount || 0);
  const [bookmarked, setBookmarked] = useState(Boolean(app.isBookmarked));

  const isCompared = slugs.includes(app.slug);

  const handleUpvote = async (e) => {
    e.preventDefault();
    if (!user) {
      toast('Sign in to upvote applications', 'info');
      navigate('/login');
      return;
    }
    const prev = upvoted;
    setUpvoted(!prev);
    setUpvoteCount((c) => (prev ? Math.max(0, c - 1) : c + 1));
    try {
      const { data } = await api.post(`/apps/${app._id}/upvote`);
      setUpvoted(data.upvoted);
      setUpvoteCount(data.upvoteCount);
    } catch {
      setUpvoted(prev);
      setUpvoteCount(app.upvoteCount || 0);
      toast('Could not update upvote', 'error');
    }
  };

  const handleBookmark = async (e) => {
    e.preventDefault();
    if (!user) {
      toast('Sign in to save applications', 'info');
      navigate('/login');
      return;
    }
    const prev = bookmarked;
    setBookmarked(!prev);
    try {
      const { data } = await api.post(`/apps/${app._id}/bookmark`);
      setBookmarked(data.bookmarked);
      toast(data.bookmarked ? 'Saved to your shelf' : 'Removed from saved', 'success');
    } catch {
      setBookmarked(prev);
      toast('Could not update bookmark', 'error');
    }
  };

  return (
    <article
      className={`surface-card p-5 flex flex-col justify-between transition-colors hover:border-[var(--text-muted)] ${
        variant === 'featured' ? 'md:p-6' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <Link to={`/app/${app.slug}`} className="flex items-start gap-3.5 group min-w-0">
            <AppLogo name={app.name} logo={app.logo} size={variant === 'featured' ? 'lg' : 'md'} />
            <div className="min-w-0">
              <h3 className="font-editorial text-lg font-semibold leading-snug group-hover:text-[var(--accent)] transition-colors truncate">
                {app.name}
              </h3>
              {app.categoryIds?.[0] && (
                <span className="font-mono-meta text-[11px] uppercase tracking-wider text-muted">
                  {app.categoryIds[0].name}
                </span>
              )}
            </div>
          </Link>

          <button
            onClick={handleBookmark}
            aria-label={bookmarked ? `Remove ${app.name} from saved` : `Save ${app.name}`}
            className={`ui-btn p-1.5 border transition-colors shrink-0 ${
              bookmarked
                ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-hairline text-muted hover:text-[var(--text-primary)]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <Link to={`/app/${app.slug}`} className="block mt-3">
          <p className="text-sm text-secondary line-clamp-2 leading-relaxed">{app.tagline}</p>
        </Link>

        {variant === 'hidden-gem' && app.hiddenGemReason && (
          <p className="mt-3 text-xs italic text-[var(--text-primary)] bg-[var(--bg-subtle)] rounded-xl px-3 py-2 border-l-2 border-[var(--accent)]">
            &ldquo;{app.hiddenGemReason}&rdquo;
          </p>
        )}
      </div>

      <div className="mt-4 pt-3.5 border-t border-hairline space-y-3">
        <AppBadges app={app} />

        <div className="flex items-center justify-between text-xs text-muted">
          <div className="flex items-center gap-3">
            <button
              onClick={handleUpvote}
              className={`ui-btn inline-flex items-center gap-1 px-2.5 py-1 border transition-colors ${
                upvoted
                  ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-hairline hover:text-[var(--text-primary)]'
              }`}
            >
              <ArrowBigUp className={`w-3.5 h-3.5 ${upvoted ? 'fill-current' : ''}`} />
              <span className="font-mono-meta">{upvoteCount}</span>
            </button>

            {app.githubMetadata?.stars > 0 && (
              <span className="inline-flex items-center gap-1 font-mono-meta">
                <Star className="w-3.5 h-3.5" />
                {app.githubMetadata.stars.toLocaleString()}
              </span>
            )}
          </div>

          <button
            onClick={() => toggleCompare(app.slug)}
            title="Add to comparison"
            className={`ui-btn inline-flex items-center gap-1 px-2.5 py-1 border transition-colors ${
              isCompared
                ? 'border-[var(--text-primary)] text-[var(--text-primary)] bg-[var(--bg-subtle)]'
                : 'border-transparent hover:border-hairline text-muted hover:text-[var(--text-primary)]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
