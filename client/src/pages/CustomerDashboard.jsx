import { CalendarCheck, CheckCircle2, Clock, CreditCard, Heart, LayoutDashboard, MessageSquare, Package, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../services/dashboardService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate, formatMoney } from '../utils/format.js';
import DashboardShell from '../components/DashboardShell.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import { getErrorMessage } from '../utils/errors.js';

export const customerNavLinks = [
  { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/customer/bookings', label: 'My Bookings', icon: CalendarCheck },
  { to: '/customer/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/customer/payments', label: 'Payment History', icon: CreditCard },
  { to: '/messages', label: 'Messages', icon: MessageSquare }
];

export default function CustomerDashboard() {
  const { data, loading, error } = useAsync(() => dashboardService.customer(), []);

  return (
    <DashboardShell
      title="Customer Dashboard"
      subtitle="Track your upcoming rentals, pending requests, payments, and saved items"
      links={customerNavLinks}
      actions={
        <Link to="/browse" className="btn-primary">
          Browse rentals
        </Link>
      }
    >
      {loading && <Spinner label="Loading your dashboard" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Upcoming rentals" value={data.stats.upcomingRentals} icon={CalendarCheck} />
            <StatCard label="Active rentals" value={data.stats.activeRentals} icon={Package} />
            <StatCard label="Pending requests" value={data.stats.pendingRequests} icon={Clock} />
            <StatCard label="Total spent" value={formatMoney(data.stats.totalSpent)} icon={CreditCard} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Completed rentals" value={data.stats.completedRentals} icon={CheckCircle2} />
            <StatCard label="Saved products" value={data.stats.wishlistCount} icon={Heart} />
            <StatCard label="Reviews written" value={data.stats.reviewsCount} icon={Star} />
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent bookings</h2>
              <Link to="/customer/bookings" className="text-sm font-semibold text-cobalt hover:underline">View all</Link>
            </div>
            {data.recentBookings.length === 0 ? (
              <p className="mt-4 text-sm text-stone">You have not requested any rentals yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-line">
                {data.recentBookings.map((booking) => (
                  <Link
                    key={booking.id}
                    to={`/bookings/${booking.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-mist/40"
                  >
                    <div>
                      <p className="font-medium">{booking.product?.title || 'Product'}</p>
                      <p className="text-xs text-stone">
                        {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">{formatMoney(booking.pricing?.total, booking.pricing?.currency)}</span>
                      <StatusBadge status={booking.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
