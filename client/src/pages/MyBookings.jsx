import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../services/bookingService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { customerNavLinks } from './CustomerDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

const STATUS_TABS = ['', 'pending', 'approved', 'payment_pending', 'confirmed', 'active', 'completed', 'cancelled', 'disputed'];

export default function MyBookings() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, error } = useAsync(
    () => bookingService.myBookings({ status: status || undefined, page, limit: 10 }),
    [status, page]
  );

  return (
    <DashboardShell title="My Bookings" subtitle="View and manage your rental requests and active bookings" links={customerNavLinks}>
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab || 'all'}
            type="button"
            onClick={() => {
              setStatus(tab);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-colors ${
              status === tab ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-white text-stone hover:text-ink'
            }`}
          >
            {tab ? tab.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading && <Spinner label="Loading bookings" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && !error && data?.bookings?.length === 0 && (
          <div className="rounded-xl border border-dashed border-line py-14 text-center">
            <p className="font-semibold">No bookings found</p>
            <Link to="/browse" className="btn-primary mt-4">Find something to rent</Link>
          </div>
        )}
        {!loading && data?.bookings?.length > 0 && (
          <>
            <div className="space-y-3">
              {data.bookings.map((booking) => (
                <Link
                  key={booking.id}
                  to={`/bookings/${booking.id}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4 transition-shadow hover:shadow-sm"
                >
                  <div>
                    <p className="font-semibold">{booking.product?.title || 'Product'}</p>
                    <p className="mt-1 text-xs text-stone">
                      {formatDate(booking.startDate)} – {formatDate(booking.endDate)} • Owner: {booking.owner?.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatMoney(booking.pricing?.total, booking.pricing?.currency)}</span>
                    <StatusBadge status={booking.status} />
                  </div>
                </Link>
              ))}
            </div>
            <Pagination pagination={data.pagination} onChange={setPage} />
          </>
        )}
      </div>
    </DashboardShell>
  );
}
