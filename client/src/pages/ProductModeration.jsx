import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/adminService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { adminNavLinks } from './AdminDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function ProductModeration() {
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [reasons, setReasons] = useState({});
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useAsync(
    () => adminService.products({ status: status || undefined, page, limit: 12 }),
    [status, page, tick]
  );

  const moderate = async (id, nextStatus) => {
    setActionError('');
    try {
      await adminService.moderateProduct(id, {
        status: nextStatus,
        reason: nextStatus === 'approved' ? undefined : reasons[id] || 'Does not meet listing guidelines'
      });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Product Moderation" subtitle="Review new listings and enforce marketplace standards" links={adminNavLinks}>
      <div className="flex flex-wrap gap-2">
        {['pending', 'approved', 'rejected', 'suspended', ''].map((tab) => (
          <button
            key={tab || 'all'}
            type="button"
            onClick={() => {
              setStatus(tab);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
              status === tab ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-white text-stone'
            }`}
          >
            {tab || 'All'}
          </button>
        ))}
      </div>

      <div className="mt-4"><Alert>{actionError}</Alert></div>

      <div className="mt-6">
        {loading && <Spinner label="Loading listings" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && !error && data?.products?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-14 text-center text-sm text-stone">
            No listings in this queue.
          </p>
        )}
        {!loading && data?.products?.length > 0 && (
          <>
            <div className="space-y-4">
              {data.products.map((product) => (
                <div key={product.id} className="rounded-xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link to={`/products/${product.id}`} className="font-semibold hover:text-cobalt">
                          {product.title}
                        </Link>
                        <StatusBadge status={product.status} />
                      </div>
                      <p className="mt-1 text-xs text-stone">
                        {product.category?.name} • Owner: {product.owner?.name} • {product.location?.city} • {formatMoney(product.pricing.daily, product.pricing.currency)}/day
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-stone">{product.description}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                    <button type="button" onClick={() => moderate(product.id, 'approved')} className="btn-primary py-1.5 text-xs">
                      Approve
                    </button>
                    <input
                      type="text"
                      value={reasons[product.id] || ''}
                      onChange={(e) => setReasons((prev) => ({ ...prev, [product.id]: e.target.value }))}
                      placeholder="Reason for rejection or suspension"
                      className="input h-8 max-w-xs py-1 text-xs"
                    />
                    <button type="button" onClick={() => moderate(product.id, 'rejected')} className="btn-secondary py-1.5 text-xs text-danger">
                      Reject
                    </button>
                    <button type="button" onClick={() => moderate(product.id, 'suspended')} className="btn-secondary py-1.5 text-xs text-danger">
                      Suspend
                    </button>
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
