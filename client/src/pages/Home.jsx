import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CreditCard, Search, ShieldCheck, Star } from 'lucide-react';
import { catalogService } from '../services/catalogService.js';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../hooks/useAuth.js';
import { recentStorage } from '../utils/storage.js';
import ProductCard from '../components/ProductCard.jsx';
import Spinner from '../components/Spinner.jsx';

const HOW_IT_WORKS = [
  {
    icon: Search,
    step: '01',
    title: 'Find what you need',
    description: 'Search by category, city, daily budget, and available dates across verified local owners.'
  },
  {
    icon: CalendarCheck,
    step: '02',
    title: 'Request & get approved',
    description: 'Pick your rental dates with transparent deposit and fee calculations before you commit.'
  },
  {
    icon: CreditCard,
    step: '03',
    title: 'Pay securely & pick up',
    description: 'Confirm your booking with secure checkout and coordinate pickup with built-in messaging.'
  },
  {
    icon: ShieldCheck,
    step: '04',
    title: 'Return & review',
    description: 'Return the item on schedule, release your security deposit, and rate the experience.'
  }
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');

  const categories = useAsync(() => catalogService.categories(), []);
  const popular = useAsync(() => catalogService.search({ sort: 'rating', limit: 4 }), []);
  const catalog = useAsync(() => catalogService.search({ sort: 'newest', limit: 8 }), []);
  const testimonials = useAsync(() => socialService.featuredReviews(), []);
  const recentlyViewed = recentStorage.get();

  const latestProducts = catalog.data?.products || [];
  const featuredProducts = latestProducts.slice(0, 4);
  const recentProducts = latestProducts.length > 4 ? latestProducts.slice(4, 8) : featuredProducts;

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city.trim()) params.set('city', city.trim());
    navigate(`/browse${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div>
      <section className="border-b border-line bg-gradient-to-b from-cobalt-soft/40 to-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-cobalt/20 bg-white px-3 py-1 text-xs font-semibold text-cobalt">
            Multi-Vendor Rental Marketplace
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
            Rent what you need. Earn from what you don’t use.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-stone">
            Cars, cameras, power tools, musical instruments, electronics and everyday equipment — verified availability and transparent pricing.
          </p>

          <form onSubmit={handleHeroSearch} className="mt-8 grid max-w-3xl gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm sm:grid-cols-[1.4fr_1fr_auto]">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What do you want to rent? (e.g. Sony camera, car, drill)"
              aria-label="Search rentals"
              className="input border-0 bg-mist/60"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (e.g. Hyderabad)"
              aria-label="City"
              className="input border-0 bg-mist/60"
            />
            <button type="submit" className="btn-primary">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/browse" className="btn-secondary">Browse all listings</Link>
            {!user && <Link to="/register" className="btn-secondary">Create an account</Link>}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Browse by category</h2>
          <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-cobalt hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {categories.loading ? (
          <Spinner label="Loading categories" />
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {(categories.data || []).slice(0, 12).map((category) => (
              <Link
                key={category.id}
                to={`/categories/${category.slug}`}
                className="rounded-xl border border-line bg-white p-4 transition-colors hover:border-cobalt hover:bg-cobalt-soft/20"
              >
                <p className="font-semibold text-ink">{category.name}</p>
                <p className="mt-1 text-xs text-stone">
                  {category.subcategories?.length ? `${category.subcategories.length} types` : 'Explore rentals'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Featured rentals</h2>
          <Link to="/browse" className="text-sm font-semibold text-cobalt hover:underline">See more</Link>
        </div>
        {featuredProducts.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-stone">Approved listings will appear here as owners publish products.</p>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Popular products</h2>
          <Link to="/browse?sort=rating" className="text-sm font-semibold text-cobalt hover:underline">Top rated</Link>
        </div>
        {popular.data?.products?.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.data.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-stone">Top-rated items appear here once customers review completed rentals.</p>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Recently added</h2>
          <Link to="/browse?sort=newest" className="text-sm font-semibold text-cobalt hover:underline">View newest</Link>
        </div>
        {recentProducts.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-stone">No listings published yet.</p>
        )}
      </section>

      {recentlyViewed.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-bold">Recently viewed</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <section className="border-y border-line bg-mist/50 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-2xl font-bold">How renting works</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="rounded-xl border border-line bg-white p-5">
                <div className="flex items-center justify-between">
                  <item.icon className="h-5 w-5 text-cobalt" aria-hidden="true" />
                  <span className="text-xs font-bold text-stone">{item.step}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-stone">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid items-center gap-8 rounded-2xl bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cobalt-soft">For Product Owners</p>
            <h2 className="mt-2 text-3xl font-bold">Turn idle gear into steady monthly income</h2>
            <p className="mt-3 text-sm text-white/80">
              Set daily, weekly, or monthly prices, require a refundable security deposit, approve every booking request, and track payouts from your Owner Dashboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link
              to={user?.roles?.includes('owner') ? '/owner/listings/new' : user ? '/profile' : '/register'}
              className="btn bg-white text-ink hover:bg-mist"
            >
              {user?.roles?.includes('owner') ? 'Create a listing' : 'Become an owner'}
            </Link>
          </div>
        </div>
      </section>

      {testimonials.data?.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="text-2xl font-bold">Customer reviews</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.data.slice(0, 3).map((review) => (
              <div key={review.id} className="rounded-xl border border-line p-5">
                <div className="flex items-center gap-1">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-3 text-sm text-ink">“{review.comment}”</p>
                <p className="mt-4 text-xs text-stone">
                  {review.reviewer?.name} on <span className="font-medium text-ink">{review.product?.title}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
