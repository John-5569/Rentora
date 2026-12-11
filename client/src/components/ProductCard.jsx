import { Link, useNavigate } from 'react-router-dom';
import { Heart, ImageOff, MapPin, Star } from 'lucide-react';
import { formatMoney } from '../utils/format.js';
import { useAuth } from '../hooks/useAuth.js';
import { useWishlist } from '../context/WishlistContext.jsx';

export default function ProductCard({ product }) {
  const image = product.images?.[0]?.url;
  const { daily, currency } = product.pricing;
  const { isAuthenticated } = useAuth();
  const wishlist = useWishlist();
  const navigate = useNavigate();

  const saved = Boolean(wishlist?.wishlistIds?.includes(product.id));

  const handleToggleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    await wishlist?.toggleWishlist(product.id);
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="group relative block overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-mist">
        {image ? (
          <img src={image} alt={product.title} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-stone">
            <ImageOff className="h-8 w-8" aria-label="No photo" />
          </div>
        )}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-2.5 top-2.5 rounded-full bg-white/90 p-2 text-ink shadow-sm transition-colors hover:bg-white"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-danger text-danger' : 'text-stone'}`} aria-hidden="true" />
        </button>
        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
          {product.isActive === false ? 'Paused' : 'Available'}
        </span>
      </div>
      <div className="space-y-2 p-4">
        <h3 className="line-clamp-1 text-base font-semibold group-hover:text-cobalt">{product.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-stone">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {product.location?.city}
        </p>
        <div className="flex items-center justify-between">
          <p className="text-sm">
            <span className="text-lg font-semibold">{formatMoney(daily, currency)}</span>
            <span className="text-stone"> / day</span>
          </p>
          {product.ratingCount > 0 ? (
            <p className="flex items-center gap-1 text-sm">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              {product.ratingAverage.toFixed(1)}
            </p>
          ) : (
            <p className="text-sm text-stone">New</p>
          )}
        </div>
      </div>
    </Link>
  );
}
