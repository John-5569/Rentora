import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

const conditions = [
  { value: '', label: 'Any condition' },
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' }
];

const sorts = [
  { value: '', label: 'Best match' },
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' }
];

const ratings = [
  { value: '', label: 'Any rating' },
  { value: '4', label: '4 stars and up' },
  { value: '3', label: '3 stars and up' }
];

const fields = ['q', 'category', 'city', 'minPrice', 'maxPrice', 'rentalUnit', 'condition', 'minRating', 'startDate', 'endDate', 'sort'];

const rentalUnits = [
  { value: '', label: 'Any rental duration' },
  { value: 'hourly', label: 'Hourly available' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly rate' },
  { value: 'monthly', label: 'Monthly rate' }
];

const toDraft = (values) => Object.fromEntries(fields.map((field) => [field, values[field] || '']));

export default function ProductFilters({ values, categories, onApply, onReset }) {
  const [draft, setDraft] = useState(toDraft(values));

  useEffect(() => {
    setDraft(toDraft(values));
  }, [values]);

  const update = (field) => (event) => setDraft((previous) => ({ ...previous, [field]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    onApply(draft);
  };

  const hasDateMismatch = Boolean(draft.startDate) !== Boolean(draft.endDate);
  const hasInvalidRange = draft.startDate && draft.endDate && draft.endDate <= draft.startDate;
  const hasPriceConflict = draft.minPrice && draft.maxPrice && Number(draft.minPrice) > Number(draft.maxPrice);
  const problem = hasDateMismatch
    ? 'Choose both a start and an end date'
    : hasInvalidRange
      ? 'The end date must be after the start date'
      : hasPriceConflict
        ? 'Minimum price cannot exceed maximum price'
        : '';

  return (
    <form onSubmit={submit} className="space-y-4" aria-label="Filter products">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone" aria-hidden="true" />
        <input
          type="search"
          value={draft.q}
          onChange={update('q')}
          placeholder="Search products, brands or descriptions"
          aria-label="Search products"
          className="input pl-9"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select value={draft.category} onChange={update('category')} aria-label="Category" className="input">
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        <input value={draft.city} onChange={update('city')} placeholder="City" aria-label="City" className="input" />
        <input type="number" min="0" value={draft.minPrice} onChange={update('minPrice')} placeholder="Min price per day" aria-label="Minimum price per day" className="input" />
        <input type="number" min="0" value={draft.maxPrice} onChange={update('maxPrice')} placeholder="Max price per day" aria-label="Maximum price per day" className="input" />
        <select value={draft.rentalUnit} onChange={update('rentalUnit')} aria-label="Rental duration" className="input">
          {rentalUnits.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select value={draft.condition} onChange={update('condition')} aria-label="Condition" className="input">
          {conditions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select value={draft.minRating} onChange={update('minRating')} aria-label="Rating" className="input">
          {ratings.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <input type="date" value={draft.startDate} onChange={update('startDate')} aria-label="Available from" className="input" />
        <input type="date" value={draft.endDate} onChange={update('endDate')} aria-label="Available until" className="input" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={draft.sort} onChange={update('sort')} aria-label="Sort by" className="input w-auto">
          {sorts.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-3">
          {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
          <button type="button" onClick={onReset} className="btn-secondary">
            Clear filters
          </button>
          <button type="submit" disabled={Boolean(problem)} className="btn-primary">
            Apply filters
          </button>
        </div>
      </div>
    </form>
  );
}
