import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AppCard } from '../../components/apps/AppCard.jsx';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function CategoryDetailPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useDocumentTitle(category?.name || 'Category', category?.description);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/categories/${slug}`)
      .then(({ data }) => {
        setCategory(data.category);
        setApps(data.applications || []);
      })
      .catch(() => setCategory(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (!category) {
    return (
      <EmptyState
        title="Category not found"
        description="The category you are looking for does not exist."
        action={<Link to="/categories" className="text-sm text-[var(--accent)] underline">All categories</Link>}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <Link to="/categories" className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-muted hover:text-[var(--text-primary)] mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> All Categories
      </Link>

      <div className="border-b border-hairline pb-6 mb-8">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">{category.name}</h1>
        <p className="text-secondary mt-2 max-w-2xl">{category.description}</p>
      </div>

      {apps.length === 0 ? (
        <EmptyState
          title="No applications in this category yet"
          description="Know a great tool that fits here? Submit it for editorial review."
          action={<Link to="/submit" className="px-4 py-2 text-sm bg-[var(--accent)] text-white">Submit an App</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {apps.map((app) => <AppCard key={app._id} app={app} />)}
        </div>
      )}
    </div>
  );
}
