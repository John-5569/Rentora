import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardService } from '../services/dashboardService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDateTime, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { ownerNavLinks } from './OwnerDashboard.jsx';
import StatCard from '../components/StatCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function Earnings() {
  const [page, setPage] = useState(1);
  const overview = useAsync(() => dashboardService.owner(), []);
  const txQuery = useAsync(() => dashboardService.transactions({ page, limit: 15 }), [page]);

  return (
    <DashboardShell title="Earnings" subtitle="Track rental payouts, platform fees, and monthly revenue" links={ownerNavLinks}>
      {overview.loading && <Spinner label="Loading earnings" />}
      {overview.error && <Alert>{getErrorMessage(overview.error)}</Alert>}
      {overview.data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total earnings" value={formatMoney(overview.data.stats.totalEarnings)} />
            <StatCard label="Completed rentals" value={overview.data.stats.completedRentals} />
            <StatCard label="Upcoming confirmed" value={overview.data.stats.upcomingBookings} />
          </div>

          {overview.data.monthlyEarnings.length > 0 && (
            <div className="rounded-xl border border-line bg-white p-5">
              <h2 className="font-semibold">Earnings trend</h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.data.monthlyEarnings}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EA" />
                    <XAxis dataKey="month" stroke="#5B6270" fontSize={12} />
                    <YAxis stroke="#5B6270" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="earnings" fill="#1F4FD8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-line bg-white p-5">
            <h2 className="font-semibold">Transaction ledger</h2>
            {txQuery.loading ? (
              <Spinner label="Loading transactions" />
            ) : txQuery.data?.transactions?.length === 0 ? (
              <p className="mt-4 text-sm text-stone">No transactions recorded yet.</p>
            ) : (
              <>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-mist text-xs uppercase text-stone">
                      <tr>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Item</th>
                        <th className="px-4 py-2.5">Amount</th>
                        <th className="px-4 py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {txQuery.data?.transactions?.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-4 py-2.5 capitalize">{tx.type.replace('_', ' ')}</td>
                          <td className="px-4 py-2.5">{tx.booking?.product?.title || tx.description || '-'}</td>
                          <td className={`px-4 py-2.5 font-semibold ${tx.direction === 'credit' ? 'text-emerald-700' : 'text-stone'}`}>
                            {tx.direction === 'credit' ? '+' : '-'}{formatMoney(tx.amount, tx.currency)}
                          </td>
                          <td className="px-4 py-2.5 text-stone">{formatDateTime(tx.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={txQuery.data.pagination} onChange={setPage} />
              </>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
