import { useEffect, useState } from 'react';
import Alert from './Alert.jsx';
import FormField from './FormField.jsx';

const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' }
];

export default function ListingForm({ categories, initialProduct = null, onSubmit, submitLabel = 'Save listing', submitting = false, serverError = '' }) {
  const [title, setTitle] = useState(initialProduct?.title || '');
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [categoryId, setCategoryId] = useState(initialProduct?.category?.id || initialProduct?.category?._id || '');
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || '');
  const [brand, setBrand] = useState(initialProduct?.brand || '');
  const [model, setModel] = useState(initialProduct?.model || '');
  const [condition, setCondition] = useState(initialProduct?.condition || 'good');
  const [hourly, setHourly] = useState(initialProduct?.pricing?.hourly || '');
  const [daily, setDaily] = useState(initialProduct?.pricing?.daily || '');
  const [weekly, setWeekly] = useState(initialProduct?.pricing?.weekly || '');
  const [monthly, setMonthly] = useState(initialProduct?.pricing?.monthly || '');
  const [securityDeposit, setSecurityDeposit] = useState(initialProduct?.securityDeposit ?? 0);
  const [address, setAddress] = useState(initialProduct?.location?.address || '');
  const [city, setCity] = useState(initialProduct?.location?.city || '');
  const [stateName, setStateName] = useState(initialProduct?.location?.state || '');
  const [latitude, setLatitude] = useState(initialProduct?.location?.point?.coordinates?.[1] ?? '');
  const [longitude, setLongitude] = useState(initialProduct?.location?.point?.coordinates?.[0] ?? '');
  const [specs, setSpecs] = useState(initialProduct?.specifications || {});
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const selectedCategory = categories.find((cat) => cat.id === categoryId);

  const handleSpecChange = (key, type, rawValue) => {
    setSpecs((prev) => {
      const next = { ...prev };
      if (type === 'boolean') {
        next[key] = Boolean(rawValue);
      } else if (rawValue === '') {
        delete next[key];
      } else if (type === 'number') {
        next[key] = Number(rawValue);
      } else {
        next[key] = rawValue;
      }
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError('');

    if (title.trim().length < 3) return setValidationError('Title must be at least 3 characters.');
    if (description.trim().length < 10) return setValidationError('Description must be at least 10 characters.');
    if (!categoryId) return setValidationError('Select a category.');
    if (!daily || Number(daily) <= 0) return setValidationError('Daily price must be greater than zero.');
    if (!city.trim()) return setValidationError('City is required.');
    if ((latitude !== '' && longitude === '') || (latitude === '' && longitude !== '')) {
      return setValidationError('Provide both latitude and longitude, or leave both blank.');
    }

    const pricing = { daily: Number(daily) };
    if (selectedCategory?.supportsHourly && hourly) pricing.hourly = Number(hourly);
    if (weekly) pricing.weekly = Number(weekly);
    if (monthly) pricing.monthly = Number(monthly);

    const location = {
      city: city.trim(),
      ...(address.trim() ? { address: address.trim() } : {}),
      ...(stateName.trim() ? { state: stateName.trim() } : {}),
      ...(latitude !== '' && longitude !== '' ? { latitude: Number(latitude), longitude: Number(longitude) } : {})
    };

    const payload = {
      title: title.trim(),
      description: description.trim(),
      categoryId,
      ...(subcategory ? { subcategory } : {}),
      ...(brand.trim() ? { brand: brand.trim() } : {}),
      ...(model.trim() ? { model: model.trim() } : {}),
      condition,
      pricing,
      securityDeposit: Number(securityDeposit) || 0,
      location,
      specifications: specs
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Alert>{validationError || serverError}</Alert>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField label="Product title" htmlFor="title">
            <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sony A7 IV Full-Frame Camera" />
          </FormField>
        </div>
        <FormField label="Category" htmlFor="category">
          <select
            id="category"
            className="input"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setSubcategory('');
              setSpecs({});
            }}
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Subcategory" htmlFor="subcategory">
          <select id="subcategory" className="input" value={subcategory} onChange={(e) => setSubcategory(e.target.value)}>
            <option value="">Select subcategory (optional)</option>
            {(selectedCategory?.subcategories || []).map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Brand" htmlFor="brand">
          <input id="brand" className="input" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Sony" />
        </FormField>
        <FormField label="Model" htmlFor="model">
          <input id="model" className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. ILCE-7M4" />
        </FormField>
        <FormField label="Condition" htmlFor="condition">
          <select id="condition" className="input" value={condition} onChange={(e) => setCondition(e.target.value)}>
            {CONDITIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Security deposit (INR)" htmlFor="securityDeposit">
          <input id="securityDeposit" type="number" min="0" className="input" value={securityDeposit} onChange={(e) => setSecurityDeposit(e.target.value)} />
        </FormField>
      </div>

      <FormField label="Description" htmlFor="description">
        <textarea id="description" rows="4" className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe condition, included accessories, and pickup details" />
      </FormField>

      {selectedCategory?.specFields?.length > 0 && (
        <div className="rounded-xl border border-line bg-mist/40 p-4">
          <h2 className="text-sm font-semibold">Category specifications ({selectedCategory.name})</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {selectedCategory.specFields.map((field) => (
              <FormField key={field.key} label={`${field.label}${field.required ? ' *' : ''}`} htmlFor={`spec-${field.key}`}>
                {field.type === 'select' ? (
                  <select
                    id={`spec-${field.key}`}
                    className="input"
                    value={specs[field.key] ?? ''}
                    onChange={(e) => handleSpecChange(field.key, field.type, e.target.value)}
                  >
                    <option value="">Select {field.label}</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : field.type === 'boolean' ? (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(specs[field.key])}
                      onChange={(e) => handleSpecChange(field.key, 'boolean', e.target.checked)}
                    />
                    Yes
                  </label>
                ) : (
                  <input
                    id={`spec-${field.key}`}
                    type={field.type === 'number' ? 'number' : 'text'}
                    className="input"
                    value={specs[field.key] ?? ''}
                    onChange={(e) => handleSpecChange(field.key, field.type, e.target.value)}
                  />
                )}
              </FormField>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold">Rental pricing (INR)</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {selectedCategory?.supportsHourly && (
            <FormField label="Hourly rate" htmlFor="hourly">
              <input id="hourly" type="number" min="1" className="input" value={hourly} onChange={(e) => setHourly(e.target.value)} />
            </FormField>
          )}
          <FormField label="Daily rate *" htmlFor="daily">
            <input id="daily" type="number" min="1" className="input" value={daily} onChange={(e) => setDaily(e.target.value)} />
          </FormField>
          <FormField label="Weekly rate" htmlFor="weekly">
            <input id="weekly" type="number" min="1" className="input" value={weekly} onChange={(e) => setWeekly(e.target.value)} />
          </FormField>
          <FormField label="Monthly rate" htmlFor="monthly">
            <input id="monthly" type="number" min="1" className="input" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
          </FormField>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold">Pickup location</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <FormField label="Street / landmark" htmlFor="address">
            <input id="address" className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>
          <FormField label="City *" htmlFor="city">
            <input id="city" className="input" value={city} onChange={(e) => setCity(e.target.value)} />
          </FormField>
          <FormField label="State" htmlFor="stateName">
            <input id="stateName" className="input" value={stateName} onChange={(e) => setStateName(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Latitude" htmlFor="latitude">
              <input id="latitude" type="number" step="any" className="input" value={latitude} onChange={(e) => setLatitude(e.target.value)} />
            </FormField>
            <FormField label="Longitude" htmlFor="longitude">
              <input id="longitude" type="number" step="any" className="input" value={longitude} onChange={(e) => setLongitude(e.target.value)} />
            </FormField>
          </div>
        </div>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary">
        {submitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}
