import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../services/bookingService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { ownerNavLinks } from './OwnerDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function RentalManagement() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useAsync(
    () => bookingService.ownerBookings({ status: status || undefined, page, limit: 12 }),
    [status, page, tick]
  );

  const runAction = async (fn) => {
    setActionError('');
    try {
      await fn();
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Rental Management" subtitle="Manage handovers, active rentals, and returns" links={ownerNavLinks}>
      <div className="flex flex-wrap gap-2">
        {['', 'confirmed', 'active', 'completed', 'cancelled', 'disputed'].map((tab) => (
          <button
            key={tab || 'all'}
            type="button"
            onClick={() => {
              setStatus(tab);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
              status === tab ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-white text-stone'
            }`}
          >
            {tab || 'All'}
          </button>
        ))}
      </div>

      <div className="mt-4"><Alert>{actionError}</Alert></div>

      <div className="mt-6">
        {loading && <Spinner label="Loading rentals" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && !error && data?.bookings?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">
            No bookings found for this filter.
          </p>
        )}
        {!loading && data?.bookings?.length > 0 && (
          <>
            <div className="space-y-3">
              {data.bookings.map((booking) => (
                <div key={booking.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                  <div>
                    <Link to={`/bookings/${booking.id}`} className="font-semibold hover:text-cobalt">
                      {booking.product?.title}
                    </Link>
                    <p className="mt-1 text-xs text-stone">
                      {booking.customer?.name} • {formatDate(booking.startDate)} – {formatDate(booking.endDate)} • {formatMoney(booking.pricing.total, booking.pricing.currency)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={booking.status} />
                    {booking.status === 'confirmed' && (
                      <button type="button" onClick={() => runAction(() => bookingService.handover(booking.id))} className="btn-primary py-1.5 text-xs">
                        Hand over
                      </button>
                    )}
                    {booking.status === 'active' && (
                      <button type="button" onClick={() => runAction(() => bookingService.completeReturn(booking.id))} className="btn-primary py-1.5 text-xs">
                        Mark returned
                      </button>
                    )}
                    <Link to={`/bookings/${booking.id}`} className="btn-secondary py-1.5 text-xs">Details</Link>
                  </div>
                </div>
              ))}
            </div>
            <Pagination pagination={data.pagination} onChange={setPage} />
          </>
        )}
      </div>
    </DashboardShell>
  );
}
