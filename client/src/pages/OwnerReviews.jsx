import { useState } from 'react';
import { Star } from 'lucide-react';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { ownerNavLinks } from './OwnerDashboard.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function OwnerReviews() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(() => socialService.ownerReviews({ page, limit: 12 }), [page]);

  return (
    <DashboardShell title="Customer Reviews" subtitle="Ratings and feedback across all your listings" links={ownerNavLinks}>
      {loading && <Spinner label="Loading reviews" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && (
        <div className="space-y-6">
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-stone">Overall owner rating</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold">
              <Star className="h-6 w-6 fill-amber-400 text-amber-400" aria-hidden="true" />
              {data.summary?.count > 0 ? `${data.summary.average.toFixed(1)} (${data.summary.count} reviews)` : 'No reviews yet'}
            </p>
          </div>

          {data.reviews.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">
              Reviews from completed rentals will appear here.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {data.reviews.map((review) => (
                  <div key={review.id} className="rounded-xl border border-line bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{review.product?.title}</p>
                        <p className="text-xs text-stone">By {review.reviewer?.name} • {formatDate(review.createdAt)}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {review.rating}
                      </span>
                    </div>
                    {review.comment && <p className="mt-3 text-sm text-ink">{review.comment}</p>}
                  </div>
                ))}
              </div>
              <Pagination pagination={data.pagination} onChange={setPage} />
            </>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
