import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paymentService } from '../services/paymentService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDateTime, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { customerNavLinks } from './CustomerDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function PaymentHistory() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(() => paymentService.myPayments({ page, limit: 12 }), [page]);

  return (
    <DashboardShell title="Payment History" subtitle="All booking payments and refunds" links={customerNavLinks}>
      {loading && <Spinner label="Loading payments" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {!loading && !error && data?.payments?.length === 0 && (
        <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">
          No payments recorded yet.
        </p>
      )}
      {!loading && data?.payments?.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist text-xs uppercase text-stone">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-4 py-3">
                      <Link to={`/bookings/${payment.booking?.id || payment.booking?._id}`} className="font-medium text-cobalt hover:underline">
                        {payment.booking?.product?.title || 'Booking'}
                      </Link>
                    </td>
                    <td className="px-4 py-3 capitalize">{payment.provider}</td>
                    <td className="px-4 py-3 font-semibold">{formatMoney(payment.amount, payment.currency)}</td>
                    <td className="px-4 py-3"><StatusBadge status={payment.status} /></td>
                    <td className="px-4 py-3 text-stone">{formatDateTime(payment.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
