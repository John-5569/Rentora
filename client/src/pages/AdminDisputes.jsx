import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/adminService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDateTime } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { adminNavLinks } from './AdminDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function AdminDisputes() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [resolutions, setResolutions] = useState({});
  const [refunds, setRefunds] = useState({});
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useAsync(
    () => adminService.disputes({ status: status || undefined, page, limit: 12 }),
    [status, page, tick]
  );

  const handleUpdate = async (id, nextStatus) => {
    setActionError('');
    try {
      await adminService.resolveDispute(id, {
        status: nextStatus,
        resolution: nextStatus === 'under_review' ? undefined : resolutions[id] || 'Reviewed by platform admin',
        refundAmount: refunds[id] ? Number(refunds[id]) : undefined
      });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Dispute Management" subtitle="Investigate and resolve booking disputes between owners and customers" links={adminNavLinks}>
      <div className="flex flex-wrap gap-2">
        {['', 'open', 'under_review', 'resolved', 'dismissed'].map((tab) => (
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

      <div className="mt-4"><Alert>{actionError}</Alert></div>

      <div className="mt-6">
        {loading && <Spinner label="Loading disputes" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && data?.disputes?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">No disputes found.</p>
        )}
        {!loading && data?.disputes?.length > 0 && (
          <>
            <div className="space-y-4">
              {data.disputes.map((dispute) => (
                <div key={dispute.id} className="rounded-xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link to={`/bookings/${dispute.booking?.id || dispute.booking?._id}`} className="font-semibold hover:text-cobalt">
                        {dispute.booking?.product?.title || 'Booking'} — {dispute.reason.replace('_', ' ')}
                      </Link>
                      <p className="mt-1 text-xs text-stone">
                        Raised by {dispute.raisedBy?.name} against {dispute.against?.name} • {formatDateTime(dispute.createdAt)}
                      </p>
                      <p className="mt-2 text-sm text-ink">{dispute.description}</p>
                    </div>
                    <StatusBadge status={dispute.status} />
                  </div>
                  {['open', 'under_review'].includes(dispute.status) && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                      <input
                        type="text"
                        placeholder="Resolution note"
                        className="input h-8 max-w-xs py-1 text-xs"
                        value={resolutions[dispute.id] || ''}
                        onChange={(e) => setResolutions((prev) => ({ ...prev, [dispute.id]: e.target.value }))}
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Refund (optional)"
                        className="input h-8 w-36 py-1 text-xs"
                        value={refunds[dispute.id] || ''}
                        onChange={(e) => setRefunds((prev) => ({ ...prev, [dispute.id]: e.target.value }))}
                      />
                      <button type="button" onClick={() => handleUpdate(dispute.id, 'under_review')} className="btn-secondary py-1.5 text-xs">
                        Under review
                      </button>
                      <button type="button" onClick={() => handleUpdate(dispute.id, 'resolved')} className="btn-primary py-1.5 text-xs">
                        Resolve
                      </button>
                      <button type="button" onClick={() => handleUpdate(dispute.id, 'dismissed')} className="btn-secondary py-1.5 text-xs text-danger">
                        Dismiss
                      </button>
                    </div>
                  )}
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
