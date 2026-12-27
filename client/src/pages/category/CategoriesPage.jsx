import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { SkeletonCard } from '../../components/common/SkeletonCard.jsx';

export function CategoriesPage() {
  useDocumentTitle('Categories', 'Browse curated software organized by domain and craft.');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-hairline pb-6 mb-8">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold">Categories</h1>
        <p className="text-secondary mt-2 max-w-2xl">
          Every category is curated to highlight dependable, well-crafted applications without clutter.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/category/${cat.slug}`}
              className="surface-card p-6 hover:border-[var(--text-primary)] transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-semibold">{cat.name}</h2>
                  <ArrowRight className="w-4 h-4 text-muted" />
                </div>
                <p className="text-sm text-secondary mt-2 leading-relaxed">{cat.description}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-hairline font-mono-meta text-xs text-muted">
                {cat.applicationCount} {cat.applicationCount === 1 ? 'application' : 'applications'}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
