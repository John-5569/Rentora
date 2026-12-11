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

export default function BookingRequests() {
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [actionError, setActionError] = useState('');
  const [reasons, setReasons] = useState({});

  const { data, loading, error } = useAsync(
    () => bookingService.ownerBookings({ status: 'pending', page, limit: 10 }),
    [page, tick]
  );

  const approve = async (id) => {
    setActionError('');
    try {
      await bookingService.approve(id);
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const reject = async (id) => {
    setActionError('');
    try {
      await bookingService.reject(id, { reason: reasons[id] || 'Unavailable for selected dates' });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Booking Requests" subtitle="Approve or decline incoming rental requests" links={ownerNavLinks}>
      <Alert>{actionError}</Alert>
      {loading && <Spinner label="Loading requests" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {!loading && !error && data?.bookings?.length === 0 && (
        <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">
          No pending booking requests right now.
        </p>
      )}
      {!loading && data?.bookings?.length > 0 && (
        <>
          <div className="space-y-4">
            {data.bookings.map((booking) => (
              <div key={booking.id} className="rounded-xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link to={`/bookings/${booking.id}`} className="font-semibold hover:text-cobalt">
                      {booking.product?.title}
                    </Link>
                    <p className="mt-1 text-sm text-stone">
                      Requested by {booking.customer?.name} • {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
                    </p>
                    {booking.customerNote && <p className="mt-2 text-xs text-stone">Note: “{booking.customerNote}”</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatMoney(booking.pricing.total, booking.pricing.currency)}</span>
                    <StatusBadge status={booking.status} />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <button type="button" onClick={() => approve(booking.id)} className="btn-primary py-2 text-xs">
                    Approve
                  </button>
                  <input
                    type="text"
                    value={reasons[booking.id] || ''}
                    onChange={(e) => setReasons((prev) => ({ ...prev, [booking.id]: e.target.value }))}
                    placeholder="Reason if rejecting"
                    className="input h-9 max-w-xs text-xs"
                  />
                  <button type="button" onClick={() => reject(booking.id)} className="btn-secondary py-2 text-xs text-danger">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
