import { useMemo, useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { catalogService } from '../services/catalogService.js';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../hooks/useAuth.js';
import { getErrorMessage } from '../utils/errors.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductFilters from '../components/ProductFilters.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

const PAGE_SIZE = 12;

export default function Browse() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const values = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  const page = Number(values.page) || 1;
  const [saveName, setSaveName] = useState('');
  const [savingSearch, setSavingSearch] = useState(false);
  const [savedTick, setSavedTick] = useState(0);

  const categories = useAsync(() => catalogService.categories(), []);
  const savedSearches = useAsync(
    () => (isAuthenticated ? socialService.savedSearches() : Promise.resolve([])),
    [isAuthenticated, savedTick]
  );
  const results = useAsync(
    () => catalogService.search({ ...values, page, limit: PAGE_SIZE }),
    [searchParams.toString()]
  );

  const apply = (filters) => {
    const next = Object.fromEntries(
      Object.entries(filters).filter(([key, value]) => key !== 'page' && value !== '')
    );
    setSearchParams(next);
  };

  const changePage = (nextPage) => {
    setSearchParams({ ...values, page: String(nextPage) });
    window.scrollTo({ top: 0 });
  };

  const handleSaveSearch = async (event) => {
    event.preventDefault();
    if (!saveName.trim()) return;
    const { page: ignoredPage, ...cleanFilters } = values;
    setSavingSearch(true);
    try {
      await socialService.saveSearch({ name: saveName.trim(), filters: cleanFilters });
      setSaveName('');
      setSavedTick((c) => c + 1);
    } finally {
      setSavingSearch(false);
    }
  };

  const handleDeleteSaved = async (id) => {
    await socialService.deleteSavedSearch(id);
    setSavedTick((c) => c + 1);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Browse rentals</h1>
      <div className="mt-6">
        <ProductFilters values={values} categories={categories.data || []} onApply={apply} onReset={() => setSearchParams({})} />
      </div>

      {isAuthenticated && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-mist/40 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone">Saved searches:</span>
            {(savedSearches.data || []).map((saved) => (
              <span key={saved.id} className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => apply(saved.filters || {})}
                  className="font-medium text-cobalt hover:underline"
                >
                  {saved.name}
                </button>
                <button type="button" onClick={() => handleDeleteSaved(saved.id)} aria-label={`Delete ${saved.name}`} className="text-stone hover:text-danger">
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
            {savedSearches.data?.length === 0 && <span className="text-xs text-stone">None yet</span>}
          </div>
          <form onSubmit={handleSaveSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Name this search"
              className="input h-8 w-44 py-1 text-xs"
            />
            <button type="submit" disabled={savingSearch || !saveName.trim()} className="btn-secondary h-8 px-3 py-1 text-xs">
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Save
            </button>
          </form>
        </div>
      )}

      <div className="mt-8">
        {results.loading && <Spinner label="Finding products" />}
        {results.error && <Alert>{getErrorMessage(results.error)}</Alert>}
        {!results.loading && !results.error && results.data?.products.length === 0 && (
          <div className="rounded-xl border border-dashed border-line py-16 text-center">
            <p className="font-semibold">No products match these filters</p>
            <p className="mt-1 text-sm text-stone">Try a wider price range, another city or different dates.</p>
          </div>
        )}
        {!results.loading && results.data?.products.length > 0 && (
          <>
            <p className="mb-4 text-sm text-stone">{results.data.pagination.total} products found</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {results.data.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination pagination={results.data.pagination} onChange={changePage} />
          </>
        )}
      </div>
    </div>
  );
}
