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

export default function AdminReports() {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [notes, setNotes] = useState({});
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useAsync(
    () => adminService.reports({ status: status || undefined, page, limit: 12 }),
    [status, page, tick]
  );

  const handleReview = async (id, nextStatus, suspendProduct = false) => {
    setActionError('');
    try {
      await adminService.reviewReport(id, {
        status: nextStatus,
        resolutionNote: notes[id] || undefined,
        suspendProduct
      });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Reported Listings" subtitle="Review user reports on listings and take moderation action" links={adminNavLinks}>
      <div className="flex flex-wrap gap-2">
        {['open', 'action_taken', 'reviewed', 'dismissed', ''].map((tab) => (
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
        {loading && <Spinner label="Loading reports" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && data?.reports?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">No reports in this queue.</p>
        )}
        {!loading && data?.reports?.length > 0 && (
          <>
            <div className="space-y-4">
              {data.reports.map((report) => (
                <div key={report.id} className="rounded-xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link to={`/products/${report.product?.id || report.product?._id}`} className="font-semibold hover:text-cobalt">
                        {report.product?.title || 'Listing'} — {report.reason}
                      </Link>
                      <p className="mt-1 text-xs text-stone">
                        Reported by {report.reporter?.name} • {formatDateTime(report.createdAt)}
                      </p>
                      <p className="mt-2 text-sm text-ink">{report.description}</p>
                    </div>
                    <StatusBadge status={report.status} />
                  </div>
                  {report.status === 'open' && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                      <input
                        type="text"
                        placeholder="Moderation note"
                        className="input h-8 max-w-xs py-1 text-xs"
                        value={notes[report.id] || ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [report.id]: e.target.value }))}
                      />
                      <button type="button" onClick={() => handleReview(report.id, 'action_taken', true)} className="btn-primary py-1.5 text-xs">
                        Suspend listing
                      </button>
                      <button type="button" onClick={() => handleReview(report.id, 'reviewed', false)} className="btn-secondary py-1.5 text-xs">
                        Mark reviewed
                      </button>
                      <button type="button" onClick={() => handleReview(report.id, 'dismissed', false)} className="btn-secondary py-1.5 text-xs">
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
