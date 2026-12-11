import { CalendarClock, CheckCircle2, ClipboardList, DollarSign, LayoutDashboard, Package, Plus, Star, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardService } from '../services/dashboardService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDateTime, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import StatCard from '../components/StatCard.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export const ownerNavLinks = [
  { to: '/owner/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/owner/listings', label: 'My Listings', icon: Package },
  { to: '/owner/requests', label: 'Booking Requests', icon: ClipboardList },
  { to: '/owner/rentals', label: 'Rental Management', icon: CalendarClock },
  { to: '/owner/earnings', label: 'Earnings', icon: Wallet },
  { to: '/owner/reviews', label: 'Reviews', icon: Star }
];

export default function OwnerDashboard() {
  const { data, loading, error } = useAsync(() => dashboardService.owner(), []);

  return (
    <DashboardShell
      title="Owner Dashboard"
      subtitle="Monitor listings, rental requests, active handovers, and earnings"
      links={ownerNavLinks}
      actions={
        <Link to="/owner/listings/new" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New listing
        </Link>
      }
    >
      {loading && <Spinner label="Loading owner analytics" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total listed products" value={data.stats.totalListedProducts} hint={`${data.stats.approvedListings} approved`} icon={Package} />
            <StatCard label="Pending requests" value={data.stats.pendingRequests} icon={ClipboardList} />
            <StatCard label="Active rentals" value={data.stats.activeRentals} hint={`${data.stats.upcomingBookings} upcoming`} icon={CalendarClock} />
            <StatCard label="Total earnings" value={formatMoney(data.stats.totalEarnings)} hint={`${data.stats.completedRentals} completed`} icon={DollarSign} />
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-lg font-semibold">Monthly earnings</h2>
            {data.monthlyEarnings.length === 0 ? (
              <p className="mt-4 text-sm text-stone">Earnings chart populates once confirmed bookings are paid.</p>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyEarnings}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EA" />
                    <XAxis dataKey="month" stroke="#5B6270" fontSize={12} />
                    <YAxis stroke="#5B6270" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="earnings" fill="#1F4FD8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-line bg-white p-5">
              <h2 className="text-lg font-semibold">Top performing listings</h2>
              {data.productPerformance.length === 0 ? (
                <p className="mt-4 text-sm text-stone">No completed or active rentals yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-line text-sm">
                  {data.productPerformance.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <p className="text-xs text-stone">{item.bookingsCount} bookings • Rating {item.ratingAverage?.toFixed(1) || 'N/A'}</p>
                      </div>
                      <span className="font-semibold">{formatMoney(item.revenue)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-line bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Recent transactions</h2>
                <Link to="/owner/earnings" className="text-sm font-semibold text-cobalt hover:underline">View all</Link>
              </div>
              {data.recentTransactions.length === 0 ? (
                <p className="mt-4 text-sm text-stone">No transactions recorded yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-line text-sm">
                  {data.recentTransactions.map((tx) => (
                    <li key={tx.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium capitalize">{tx.type.replace('_', ' ')}</p>
                        <p className="text-xs text-stone">{formatDateTime(tx.createdAt)}</p>
                      </div>
                      <span className={`font-semibold ${tx.direction === 'credit' ? 'text-emerald-700' : 'text-stone'}`}>
                        {tx.direction === 'credit' ? '+' : '-'}{formatMoney(tx.amount, tx.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent customer reviews</h2>
              <Link to="/owner/reviews" className="text-sm font-semibold text-cobalt hover:underline">View all</Link>
            </div>
            {data.recentReviews.length === 0 ? (
              <p className="mt-4 text-sm text-stone">No customer reviews yet.</p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {data.recentReviews.map((review) => (
                  <div key={review.id} className="rounded-lg border border-line p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{review.product?.title}</span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="h-4 w-4 text-cobalt" aria-hidden="true" />
                        {review.rating}/5
                      </span>
                    </div>
                    {review.comment && <p className="mt-2 text-stone">{review.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
