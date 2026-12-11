import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { catalogService } from '../services/catalogService.js';
import { useAsync } from '../hooks/useAsync.js';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import { getErrorMessage } from '../utils/errors.js';

export default function CategoryDetails() {
  const { slug } = useParams();
  const [page, setPage] = useState(1);

  const category = useAsync(() => catalogService.category(slug), [slug]);
  const products = useAsync(() => catalogService.search({ category: slug, page, limit: 12 }), [slug, page]);

  if (category.loading) return <Spinner label="Loading category" />;
  if (category.error) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Category not found</h1>
        <Link to="/browse" className="btn-primary mt-5">Browse all rentals</Link>
      </div>
    );
  }

  const cat = category.data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-2xl border border-line bg-mist/50 p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-cobalt">Category</p>
        <h1 className="mt-1 text-3xl font-bold">{cat.name}</h1>
        {cat.description && <p className="mt-2 max-w-2xl text-stone">{cat.description}</p>}
        {cat.subcategories?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {cat.subcategories.map((sub) => (
              <span key={sub} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink">
                {sub}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        {products.loading && <Spinner label="Loading listings" />}
        {products.error && <Alert>{getErrorMessage(products.error)}</Alert>}
        {!products.loading && !products.error && products.data?.products.length === 0 && (
          <div className="rounded-xl border border-dashed border-line py-14 text-center">
            <p className="font-semibold">No active listings in {cat.name} yet</p>
            <Link to="/owner/listings/new" className="btn-secondary mt-4">Be the first to list</Link>
          </div>
        )}
        {!products.loading && products.data?.products.length > 0 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.data.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination pagination={products.data.pagination} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
