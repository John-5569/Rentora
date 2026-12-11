import { Activity, AlertTriangle, CalendarCheck, DollarSign, Flag, FolderTree, LayoutDashboard, Package, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminService } from '../services/adminService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDateTime, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import StatCard from '../components/StatCard.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export const adminNavLinks = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/products', label: 'Product Moderation', icon: Package },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/admin/reports', label: 'Reports', icon: Flag }
];

export default function AdminDashboard() {
  const { data, loading, error } = useAsync(() => adminService.stats(), []);

  return (
    <DashboardShell title="Admin Dashboard" subtitle="Platform metrics, moderation queues, and recent activity" links={adminNavLinks}>
      {loading && <Spinner label="Loading platform analytics" />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Registered users" value={data.users.total} hint={`${data.users.owners} owners • ${data.users.customers} customers`} icon={Users} />
            <StatCard label="Product listings" value={data.products.total} hint={`${data.products.pending} pending review`} icon={Package} />
            <StatCard label="Total bookings" value={data.bookings.total} hint={`${data.bookings.active} active now`} icon={CalendarCheck} />
            <StatCard label="Platform revenue" value={formatMoney(data.revenue.platformRevenue)} hint={`Volume: ${formatMoney(data.revenue.grossVolume)}`} icon={DollarSign} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Pending listings" value={data.moderation.pendingProducts} icon={Package} />
            <StatCard label="Open disputes" value={data.moderation.openDisputes} icon={AlertTriangle} />
            <StatCard label="Open reports" value={data.moderation.openReports} icon={Flag} />
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-lg font-semibold">Monthly booking volume</h2>
            {data.monthlySeries.length === 0 ? (
              <p className="mt-4 text-sm text-stone">Booking volume trends will appear as rentals are created.</p>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EA" />
                    <XAxis dataKey="month" stroke="#5B6270" fontSize={12} />
                    <YAxis stroke="#5B6270" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="volume" fill="#1F4FD8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Activity className="h-5 w-5 text-cobalt" aria-hidden="true" />
              Recent audit activity
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="mt-4 text-sm text-stone">No audit log events recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line text-sm">
                {data.recentActivity.map((log) => (
                  <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <span className="font-semibold capitalize">{log.action.replace(/_/g, ' ')}</span>
                      <span className="ml-2 text-xs text-stone">
                        by {log.actor?.name || 'System'} • {log.entityType}
                      </span>
                    </div>
                    <span className="text-xs text-stone">{formatDateTime(log.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
