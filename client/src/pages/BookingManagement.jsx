import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/adminService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { adminNavLinks } from './AdminDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function BookingManagement() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(
    () => adminService.bookings({ status: status || undefined, page, limit: 15 }),
    [status, page]
  );

  return (
    <DashboardShell title="Booking Management" subtitle="Monitor rental bookings across all users" links={adminNavLinks}>
      <div className="flex flex-wrap gap-2">
        {['', 'pending', 'approved', 'payment_pending', 'confirmed', 'active', 'completed', 'cancelled', 'disputed'].map((tab) => (
          <button
            key={tab || 'all'}
            type="button"
            onClick={() => { setStatus(tab); setPage(1); }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
              status === tab ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-white text-stone'
            }`}
          >
            {tab ? tab.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading && <Spinner label="Loading bookings" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && data?.bookings?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">No bookings found.</p>
        )}
        {!loading && data?.bookings?.length > 0 && (
          <>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-sm">
                <thead className="bg-mist text-xs uppercase text-stone">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td className="px-4 py-3">
                        <Link to={`/bookings/${booking.id}`} className="font-medium text-cobalt hover:underline">
                          {booking.product?.title || 'Product'}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{booking.customer?.name}</td>
                      <td className="px-4 py-3">{booking.owner?.name}</td>
                      <td className="px-4 py-3 text-stone">{formatDate(booking.startDate)} – {formatDate(booking.endDate)}</td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(booking.pricing.total, booking.pricing.currency)}</td>
                      <td className="px-4 py-3"><StatusBadge status={booking.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} onChange={setPage} />
          </>
        )}
      </div>
    </DashboardShell>
  );
}
