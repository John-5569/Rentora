import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatDateTime } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function Notifications() {
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const wishlist = useWishlist();

  const { data, loading, error } = useAsync(() => socialService.notifications({ page, limit: 15 }), [page, tick]);

  const markRead = async (id) => {
    await socialService.markNotificationRead(id);
    setTick((c) => c + 1);
    wishlist?.refresh();
  };

  const markAllRead = async () => {
    await socialService.markAllNotificationsRead();
    setTick((c) => c + 1);
    wishlist?.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Notifications</h1>
        <button type="button" onClick={markAllRead} className="btn-secondary text-xs">
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Mark all read
        </button>
      </div>

      <div className="mt-6">
        {loading && <Spinner label="Loading notifications" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && !error && data?.notifications?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">
            You are all caught up.
          </p>
        )}
        {!loading && data?.notifications?.length > 0 && (
          <>
            <div className="space-y-3">
              {data.notifications.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-4 rounded-xl border p-4 ${
                    item.readAt ? 'border-line bg-white' : 'border-cobalt/30 bg-cobalt-soft/20'
                  }`}
                >
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm text-stone">{item.message}</p>
                    <p className="mt-2 text-xs text-stone">{formatDateTime(item.createdAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.link && (
                      <Link to={item.link} className="btn-secondary px-3 py-1.5 text-xs">
                        View
                      </Link>
                    )}
                    {!item.readAt && (
                      <button type="button" onClick={() => markRead(item.id)} className="text-xs font-semibold text-cobalt hover:underline">
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <Pagination pagination={data.pagination} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
