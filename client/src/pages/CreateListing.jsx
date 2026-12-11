import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalogService } from '../services/catalogService.js';
import { useAsync } from '../hooks/useAsync.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { ownerNavLinks } from './OwnerDashboard.jsx';
import ListingForm from '../components/ListingForm.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function CreateListing() {
  const navigate = useNavigate();
  const categories = useAsync(() => catalogService.categories(), []);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (payload) => {
    setServerError('');
    setSubmitting(true);
    try {
      const created = await catalogService.createProduct(payload);
      if (files.length > 0) {
        const formData = new FormData();
        files.slice(0, 8).forEach((file) => formData.append('images', file));
        try {
          await catalogService.uploadImages(created.id, formData);
        } catch (uploadError) {
          navigate(`/owner/listings/${created.id}/edit`, {
            state: { notice: `Listing created, but photo upload failed: ${getErrorMessage(uploadError)}` }
          });
          return;
        }
      }
      navigate('/owner/listings');
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell title="Create Listing" subtitle="New listings are reviewed by an admin before appearing in public search" links={ownerNavLinks}>
      {categories.loading && <Spinner label="Loading categories" />}
      {categories.error && <Alert>{getErrorMessage(categories.error)}</Alert>}
      {categories.data && (
        <div className="space-y-6 rounded-xl border border-line bg-white p-6">
          <div>
            <label htmlFor="create-photos" className="block text-sm font-medium">Product photos (optional, up to 8)</label>
            <input
              id="create-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="mt-2 block w-full text-sm text-stone"
            />
          </div>
          <ListingForm
            categories={categories.data}
            onSubmit={handleSubmit}
            submitLabel="Publish for review"
            submitting={submitting}
            serverError={serverError}
          />
        </div>
      )}
    </DashboardShell>
  );
}
