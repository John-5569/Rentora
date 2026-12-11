import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { adminService } from '../services/adminService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { adminNavLinks } from './AdminDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function UserManagement() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [reasons, setReasons] = useState({});
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useAsync(
    () => adminService.users({ q: q || undefined, role: role || undefined, status: status || undefined, page, limit: 15 }),
    [q, role, status, page, tick]
  );

  const toggleStatus = async (user) => {
    setActionError('');
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      await adminService.updateUserStatus(user.id, {
        status: nextStatus,
        reason: nextStatus === 'suspended' ? reasons[user.id] || 'Policy violation' : undefined
      });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const toggleVerify = async (user) => {
    setActionError('');
    try {
      await adminService.verifyOwner(user.id, !user.ownerVerified);
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="User Management" subtitle="Verify owners, inspect roles, and manage account suspensions" links={adminNavLinks}>
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search name or email"
          className="input"
        />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="input">
          <option value="">All roles</option>
          <option value="customer">Customer</option>
          <option value="owner">Owner</option>
          <option value="admin">Admin</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="mt-4"><Alert>{actionError}</Alert></div>

      <div className="mt-6">
        {loading && <Spinner label="Loading users" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && data?.users?.length > 0 && (
          <>
            <div className="space-y-3">
              {data.users.map((user) => (
                <div key={user.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{user.name}</span>
                      {user.ownerVerified && <BadgeCheck className="h-4 w-4 text-cobalt" aria-label="Verified owner" />}
                      <StatusBadge status={user.status} />
                    </div>
                    <p className="mt-1 text-xs text-stone">
                      {user.email} • Roles: {user.roles.join(', ')} • Joined {formatDate(user.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {user.roles.includes('owner') && (
                      <button type="button" onClick={() => toggleVerify(user)} className="btn-secondary py-1.5 text-xs">
                        {user.ownerVerified ? 'Unverify owner' : 'Verify owner'}
                      </button>
                    )}
                    {!user.roles.includes('admin') && (
                      <>
                        {user.status === 'active' && (
                          <input
                            type="text"
                            value={reasons[user.id] || ''}
                            onChange={(e) => setReasons((prev) => ({ ...prev, [user.id]: e.target.value }))}
                            placeholder="Suspension reason"
                            className="input h-8 w-40 py-1 text-xs"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => toggleStatus(user)}
                          className={`btn-secondary py-1.5 text-xs ${user.status === 'active' ? 'text-danger' : 'text-emerald-700'}`}
                        >
                          {user.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      </>
                    )}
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
