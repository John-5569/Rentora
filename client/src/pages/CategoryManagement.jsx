import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { catalogService } from '../services/catalogService.js';
import { adminService } from '../services/adminService.js';
import { useAsync } from '../hooks/useAsync.js';
import { getErrorMessage } from '../utils/errors.js';
import DashboardShell from '../components/DashboardShell.jsx';
import { adminNavLinks } from './AdminDashboard.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function CategoryManagement() {
  const [tick, setTick] = useState(0);
  const { data: categories, loading, error } = useAsync(() => catalogService.categories(true), [tick]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subcategoriesInput, setSubcategoriesInput] = useState('');
  const [supportsHourly, setSupportsHourly] = useState(false);
  const [specFields, setSpecFields] = useState([]);
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const addSpecField = () => {
    setSpecFields((prev) => [...prev, { key: '', label: '', type: 'text', required: false, options: [] }]);
  };

  const updateSpec = (idx, patch) => {
    setSpecFields((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setActionError('');
    setSubmitting(true);
    try {
      const subcategories = subcategoriesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const cleanedSpecs = specFields
        .filter((f) => f.key.trim() && f.label.trim())
        .map((f) => ({
          key: f.key.trim(),
          label: f.label.trim(),
          type: f.type,
          required: Boolean(f.required),
          options: f.type === 'select' ? (f.optionsText || '').split(',').map((o) => o.trim()).filter(Boolean) : []
        }));

      await adminService.createCategory({
        name: name.trim(),
        description: description.trim() || undefined,
        subcategories,
        supportsHourly,
        specFields: cleanedSpecs
      });
      setName('');
      setDescription('');
      setSubcategoriesInput('');
      setSupportsHourly(false);
      setSpecFields([]);
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (category) => {
    setActionError('');
    try {
      await adminService.updateCategory(category.id, { isActive: !category.isActive });
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    setActionError('');
    try {
      await adminService.deleteCategory(id);
      setTick((c) => c + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Category Management" subtitle="Configure marketplace categories and dynamic product specification rules" links={adminNavLinks}>
      <form onSubmit={handleCreate} className="space-y-4 rounded-xl border border-line bg-white p-5">
        <h2 className="font-semibold">Create new category</h2>
        <Alert>{actionError}</Alert>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required className="input" placeholder="Category name (e.g. Drones)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" placeholder="Subcategories (comma-separated)" value={subcategoriesInput} onChange={(e) => setSubcategoriesInput(e.target.value)} />
        </div>
        <input className="input" placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={supportsHourly} onChange={(e) => setSupportsHourly(e.target.checked)} />
          Supports hourly rental pricing
        </label>

        <div className="space-y-2 border-t border-line pt-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Custom specification fields</span>
            <button type="button" onClick={addSpecField} className="btn-secondary py-1 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add field
            </button>
          </div>
          {specFields.map((field, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-5">
              <input className="input text-xs" placeholder="key (e.g. wattage)" value={field.key} onChange={(e) => updateSpec(idx, { key: e.target.value })} />
              <input className="input text-xs" placeholder="Label" value={field.label} onChange={(e) => updateSpec(idx, { label: e.target.value })} />
              <select className="input text-xs" value={field.type} onChange={(e) => updateSpec(idx, { type: e.target.value })}>
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="select">Select</option>
                <option value="boolean">Boolean</option>
              </select>
              {field.type === 'select' ? (
                <input className="input text-xs" placeholder="Options (comma-sep)" value={field.optionsText || ''} onChange={(e) => updateSpec(idx, { optionsText: e.target.value })} />
              ) : (
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={field.required} onChange={(e) => updateSpec(idx, { required: e.target.checked })} />
                  Required
                </label>
              )}
              <button type="button" onClick={() => setSpecFields((prev) => prev.filter((_, i) => i !== idx))} className="btn-secondary py-1 text-xs text-danger">
                Remove
              </button>
            </div>
          ))}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Creating...' : 'Create category'}
        </button>
      </form>

      <div className="mt-8">
        {loading && <Spinner label="Loading categories" />}
        {error && <Alert>{getErrorMessage(error)}</Alert>}
        {categories && (
          <div className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                <div>
                  <p className="font-semibold">
                    {cat.name}{' '}
                    {!cat.isActive && <span className="ml-2 rounded-full bg-mist px-2 py-0.5 text-xs text-stone">Inactive</span>}
                  </p>
                  <p className="mt-1 text-xs text-stone">
                    Slug: {cat.slug} • {cat.supportsHourly ? 'Hourly supported' : 'Daily+ only'} • {cat.specFields?.length || 0} spec fields
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => toggleActive(cat)} className="btn-secondary py-1.5 text-xs">
                    {cat.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button type="button" onClick={() => handleDelete(cat.id)} className="btn-secondary py-1.5 text-xs text-danger">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
