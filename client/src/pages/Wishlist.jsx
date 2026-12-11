import { useState } from 'react';
import { Link } from 'react-router-dom';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { customerNavLinks } from './CustomerDashboard.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function Wishlist() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(() => socialService.wishlist({ page, limit: 12 }), [page]);

  return (
    <DashboardShell title="Saved Products" subtitle="Listings you bookmarked for upcoming rentals" links={customerNavLinks}>
      {loading && <Spinner label="Loading wishlist" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {!loading && !error && data?.products?.length === 0 && (
        <div className="rounded-xl border border-dashed border-line py-14 text-center">
          <p className="font-semibold">Your wishlist is empty</p>
          <Link to="/browse" className="btn-primary mt-4">Explore rentals</Link>
        </div>
      )}
      {!loading && data?.products?.length > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
