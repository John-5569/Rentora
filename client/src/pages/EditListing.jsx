import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Calendar, Trash2, Upload } from 'lucide-react';
import { catalogService } from '../services/catalogService.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { ownerNavLinks } from './OwnerDashboard.jsx';
import ListingForm from '../components/ListingForm.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function EditListing() {
  const { id } = useParams();
  const location = useLocation();
  const [tick, setTick] = useState(0);

  const categories = useAsync(() => catalogService.categories(), []);
  const productQuery = useAsync(() => catalogService.product(id), [id, tick]);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');

  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockReason, setBlockReason] = useState('');

  const handleSubmit = async (payload) => {
    setServerError('');
    setNotice('');
    setSubmitting(true);
    try {
      await catalogService.updateProduct(id, payload);
      setNotice('Listing updated successfully.');
      setTick((c) => c + 1);
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async (event) => {
    const selected = Array.from(event.target.files || []);
    if (selected.length === 0) return;
    setServerError('');
    const formData = new FormData();
    selected.forEach((file) => formData.append('images', file));
    try {
      await catalogService.uploadImages(id, formData);
      setNotice('Images uploaded.');
      setTick((c) => c + 1);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const handleRemoveImage = async (publicId) => {
    setServerError('');
    try {
      await catalogService.removeImage(id, publicId);
      setTick((c) => c + 1);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const handleBlockDates = async (event) => {
    event.preventDefault();
    setServerError('');
    try {
      await catalogService.addBlockedDates(id, {
        startDate: blockStart,
        endDate: blockEnd,
        reason: blockReason.trim() || undefined
      });
      setBlockStart('');
      setBlockEnd('');
      setBlockReason('');
      setNotice('Unavailable dates added.');
      setTick((c) => c + 1);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const handleRemoveBlock = async (blockId) => {
    setServerError('');
    try {
      await catalogService.removeBlockedDates(id, blockId);
      setTick((c) => c + 1);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <DashboardShell title="Edit Listing" subtitle="Update listing details, photos, and blocked dates" links={ownerNavLinks}>
      {(categories.loading || productQuery.loading) && <Spinner label="Loading listing" />}
      {(categories.error || productQuery.error) && (
        <Alert>{getErrorMessage(categories.error || productQuery.error)}</Alert>
      )}
      {categories.data && productQuery.data && (
        <div className="space-y-8">
          <Alert type="success">{notice}</Alert>

          <div className="rounded-xl border border-line bg-white p-6">
            <h2 className="text-lg font-semibold">Photos</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {(productQuery.data.images || []).map((image) => (
                <div key={image.publicId} className="relative h-24 w-32 overflow-hidden rounded-lg border border-line">
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(image.publicId)}
                    aria-label="Remove image"
                    className="absolute right-1 top-1 rounded bg-white/90 p-1 text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <label className="btn-secondary mt-4 cursor-pointer">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload photos
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="hidden" />
            </label>
          </div>

          <div className="rounded-xl border border-line bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Calendar className="h-5 w-5 text-cobalt" aria-hidden="true" />
              Availability & blocked dates
            </h2>
            <form onSubmit={handleBlockDates} className="mt-4 grid gap-3 sm:grid-cols-4">
              <input type="date" required value={blockStart} onChange={(e) => setBlockStart(e.target.value)} className="input" aria-label="Block start date" />
              <input type="date" required value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} className="input" aria-label="Block end date" />
              <input type="text" value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Reason (optional)" className="input" />
              <button type="submit" className="btn-secondary">Block dates</button>
            </form>
            {(productQuery.data.blockedDates || []).length > 0 && (
              <ul className="mt-4 space-y-2 text-sm">
                {productQuery.data.blockedDates.map((range) => (
                  <li key={range._id || range.id} className="flex items-center justify-between rounded-lg bg-mist px-3 py-2">
                    <span>
                      {formatDate(range.startDate)} – {formatDate(range.endDate)}
                      {range.reason ? ` (${range.reason})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlock(range._id || range.id)}
                      className="text-xs font-semibold text-danger hover:underline"
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-line bg-white p-6">
            <ListingForm
              categories={categories.data}
              initialProduct={productQuery.data}
              onSubmit={handleSubmit}
              submitLabel="Save changes"
              submitting={submitting}
              serverError={serverError}
            />
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
