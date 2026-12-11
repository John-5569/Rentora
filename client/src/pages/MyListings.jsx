import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { catalogService } from '../services/catalogService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { ownerNavLinks } from './OwnerDashboard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function MyListings() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useAsync(
    () => catalogService.myProducts({ status: status || undefined, page, limit: 10 }),
    [status, page, tick]
  );

  const toggleActive = async (product) => {
    setActionError('');
    try {
      await catalogService.updateProduct(product.id, { isActive: !product.isActive });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    setActionError('');
    try {
      await catalogService.deleteProduct(id);
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell
      title="My Listings"
      subtitle="Manage pricing, status, photos, and availability for your rental items"
      links={ownerNavLinks}
      actions={
        <Link to="/owner/listings/new" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add listing
        </Link>
      }
    >
      <div className="flex flex-wrap gap-2">
        {['', 'pending', 'approved', 'rejected', 'suspended'].map((tab) => (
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
        {loading && <Spinner label="Loading your listings" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {!loading && !error && data?.products?.length === 0 && (
          <div className="rounded-xl border border-dashed border-line py-14 text-center">
            <p className="font-semibold">No listings yet</p>
            <Link to="/owner/listings/new" className="btn-primary mt-4">Create your first listing</Link>
          </div>
        )}
        {!loading && data?.products?.length > 0 && (
          <>
            <div className="space-y-3">
              {data.products.map((product) => (
                <div key={product.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/products/${product.id}`} className="font-semibold hover:text-cobalt">
                        {product.title}
                      </Link>
                      <StatusBadge status={product.status} />
                      {!product.isActive && (
                        <span className="rounded-full bg-mist px-2 py-0.5 text-xs text-stone">Paused</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone">
                      {product.category?.name} • {product.location?.city} • {formatMoney(product.pricing.daily, product.pricing.currency)} / day
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => toggleActive(product)} className="btn-secondary px-3 py-1.5 text-xs">
                      {product.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <Link to={`/owner/listings/${product.id}/edit`} className="btn-secondary px-3 py-1.5 text-xs">
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Link>
                    <button type="button" onClick={() => handleDelete(product.id)} className="btn-secondary px-3 py-1.5 text-xs text-danger">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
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
