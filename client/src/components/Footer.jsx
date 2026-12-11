import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-line bg-mist/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="font-display text-xl font-bold tracking-tight text-ink">
            Rentora
          </Link>
          <p className="mt-2 text-sm text-stone">
            A multi-category rental marketplace where owners monetize idle gear and customers rent with verified availability and transparent pricing.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Marketplace</h3>
          <ul className="mt-3 space-y-2 text-sm text-stone">
            <li><Link to="/browse" className="hover:text-ink">Browse rentals</Link></li>
            <li><Link to="/browse?sort=rating" className="hover:text-ink">Top rated</Link></li>
            <li><Link to="/browse?sort=newest" className="hover:text-ink">Recently added</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Renting & Hosting</h3>
          <ul className="mt-3 space-y-2 text-sm text-stone">
            <li><Link to="/customer/dashboard" className="hover:text-ink">Customer dashboard</Link></li>
            <li><Link to="/owner/dashboard" className="hover:text-ink">Owner dashboard</Link></li>
            <li><Link to="/owner/listings/new" className="hover:text-ink">List a product</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-stone">
            <li><Link to="/about" className="hover:text-ink">About Rentora</Link></li>
            <li><Link to="/contact" className="hover:text-ink">Contact & support</Link></li>
            <li><Link to="/register" className="hover:text-ink">Create an account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-stone">
        Rentora Multi-Vendor Rental Marketplace
      </div>
    </footer>
  );
}
