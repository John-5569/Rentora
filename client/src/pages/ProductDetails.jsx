import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, Calendar, Flag, Heart, ImageOff, MapPin, MessageSquare, Shield, Star } from 'lucide-react';
import { catalogService } from '../services/catalogService.js';
import { bookingService } from '../services/bookingService.js';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../hooks/useAuth.js';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatCondition, formatDate, formatMoney } from '../utils/format.js';
import { recentStorage } from '../utils/storage.js';
import { getErrorMessage } from '../utils/errors.js';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

const priceRows = [
  ['hourly', 'Per hour', 'hour'],
  ['daily', 'Per day', 'day'],
  ['weekly', 'Per week', 'week'],
  ['monthly', 'Per month', 'month']
];

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const wishlist = useWishlist();

  const { data: product, loading, error } = useAsync(() => catalogService.product(id), [id]);
  const availability = useAsync(() => catalogService.availability(id), [id]);
  const reviewsData = useAsync(() => socialService.productReviews(id, { limit: 10 }), [id]);

  const [activeImage, setActiveImage] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [unit, setUnit] = useState('day');
  const [customerNote, setCustomerNote] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoting, setQuoting] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('misleading');
  const [reportDescription, setReportDescription] = useState('');
  const [reportFeedback, setReportFeedback] = useState('');

  useEffect(() => {
    if (product) {
      recentStorage.add(product);
    }
  }, [product]);

  useEffect(() => {
    if (!product || !startDate || !endDate) {
      setQuote(null);
      setQuoteError('');
      return;
    }
    if (endDate <= startDate) {
      setQuote(null);
      setQuoteError('End date must be after start date');
      return;
    }
    let active = true;
    setQuoting(true);
    setQuoteError('');
    bookingService
      .quote({ productId: product.id, startDate, endDate, unit })
      .then((res) => active && setQuote(res.pricing))
      .catch((err) => {
        if (active) {
          setQuote(null);
          setQuoteError(getErrorMessage(err));
        }
      })
      .finally(() => active && setQuoting(false));
    return () => {
      active = false;
    };
  }, [product, startDate, endDate, unit]);

  if (loading) return <Spinner label="Loading product" />;

  if (error) {
    const missing = error.response?.status === 404 || error.response?.status === 400;
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">{missing ? 'Product not found' : 'Could not load this product'}</h1>
        <p className="mt-2 text-stone">{missing ? 'It may have been removed or is not available.' : 'Check your connection and try again.'}</p>
        <Link to="/browse" className="btn-primary mt-6">Back to browse</Link>
      </div>
    );
  }

  const images = product.images || [];
  const specifications = Object.entries(product.specifications || {});
  const isOwner = user && String(product.owner?.id || product.owner?._id) === String(user.id || user._id);
  const saved = Boolean(wishlist?.wishlistIds?.includes(product.id));
  const availableUnits = priceRows.filter(([key]) => product.pricing?.[key] > 0);
  const unavailableRanges = [
    ...(availability.data?.bookedRanges || []).map((r) => ({ ...r, label: 'Booked' })),
    ...(availability.data?.blockedDates || []).map((r) => ({ ...r, label: r.reason || 'Blocked by owner' }))
  ];

  const handleBook = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    setBookingError('');
    setBookingSubmitting(true);
    try {
      const booking = await bookingService.create({
        productId: product.id,
        startDate,
        endDate,
        unit,
        customerNote: customerNote.trim() || undefined
      });
      navigate(`/bookings/${booking.id}`);
    } catch (err) {
      setBookingError(getErrorMessage(err));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleMessageOwner = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    const conversation = await socialService.startConversation({
      recipientId: product.owner.id || product.owner._id,
      productId: product.id
    });
    navigate(`/messages/${conversation.id}`);
  };

  const handleReportSubmit = async (event) => {
    event.preventDefault();
    setReportFeedback('');
    try {
      await catalogService.reportProduct(product.id, { reason: reportReason, description: reportDescription });
      setReportFeedback('Report submitted. Thank you for helping keep Rentora safe.');
      setReportDescription('');
      setReportOpen(false);
    } catch (err) {
      setReportFeedback(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-mist">
          {images[activeImage] ? (
            <img src={images[activeImage].url} alt={product.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-stone">
              <ImageOff className="h-10 w-10" aria-label="No photos" />
            </div>
          )}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {images.map((image, index) => (
              <button
                key={image.publicId}
                type="button"
                onClick={() => setActiveImage(index)}
                aria-label={`Show photo ${index + 1}`}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${index === activeImage ? 'border-cobalt' : 'border-transparent'}`}
              >
                <img src={image.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <h2 className="mt-8 text-lg font-semibold">About this product</h2>
        <p className="mt-2 whitespace-pre-line text-stone">{product.description}</p>

        {specifications.length > 0 && (
          <>
            <h2 className="mt-8 text-lg font-semibold">Specifications</h2>
            <dl className="mt-3 divide-y divide-line rounded-xl border border-line">
              {specifications.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-stone">{key}</dt>
                  <dd className="font-medium">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <div className="mt-8 rounded-xl border border-line p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Calendar className="h-5 w-5 text-cobalt" aria-hidden="true" />
            Availability calendar
          </h2>
          {unavailableRanges.length === 0 ? (
            <p className="mt-2 text-sm text-stone">No upcoming booked or blocked dates. Open for immediate requests.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {unavailableRanges.map((range, idx) => (
                <li key={range.id || idx} className="flex items-center justify-between rounded-lg bg-mist px-3 py-2">
                  <span>{formatDate(range.startDate)} – {formatDate(range.endDate)}</span>
                  <span className="text-xs font-medium text-stone">{range.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-8 rounded-xl border border-line p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Shield className="h-5 w-5 text-cobalt" aria-hidden="true" />
            Rental & cancellation policies
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-stone">
            <li>Security deposit is held at checkout and released after safe return.</li>
            <li>Full refund if cancelled 48+ hours before rental start date.</li>
            <li>50% rental refund + full deposit refund between 24 and 48 hours before start.</li>
            <li>Full security deposit refund for cancellations under 24 hours before handover.</li>
          </ul>
        </div>

        <div className="mt-8">
          <h2 className="text-lg font-semibold">Customer reviews ({product.ratingCount || 0})</h2>
          {reviewsData.loading ? (
            <Spinner label="Loading reviews" />
          ) : reviewsData.data?.reviews?.length === 0 ? (
            <p className="mt-2 text-sm text-stone">No customer reviews yet for this listing.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {reviewsData.data?.reviews?.map((review) => (
                <div key={review.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{review.reviewer?.name || 'Customer'}</span>
                    <span className="flex items-center gap-1 text-sm">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                      {review.rating}
                    </span>
                  </div>
                  {review.comment && <p className="mt-2 text-sm text-stone">{review.comment}</p>}
                  <p className="mt-2 text-xs text-stone">{formatDate(review.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-stone">{product.category?.name}{product.subcategory ? ` • ${product.subcategory}` : ''}</p>
            <button
              type="button"
              onClick={() => (isAuthenticated ? wishlist?.toggleWishlist(product.id) : navigate('/login'))}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Heart className={`h-4 w-4 ${saved ? 'fill-danger text-danger' : ''}`} aria-hidden="true" />
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>
          <h1 className="mt-1 text-3xl font-bold">{product.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-stone">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {[product.location.address, product.location.city, product.location.state].filter(Boolean).join(', ')}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              {product.ratingCount > 0 ? `${product.ratingAverage.toFixed(1)} (${product.ratingCount} reviews)` : 'No reviews yet'}
            </span>
            <span className="text-stone">• Condition: {formatCondition(product.condition)}</span>
          </p>
        </div>

        <div className="rounded-xl border border-line p-5">
          <h2 className="font-semibold">Rental prices</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {availableUnits.map(([key, label]) => (
              <li key={key} className="flex justify-between">
                <span className="text-stone">{label}</span>
                <span className="font-semibold">{formatMoney(product.pricing[key], product.pricing.currency)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-line pt-2">
              <span className="text-stone">Security deposit</span>
              <span className="font-semibold">{formatMoney(product.securityDeposit, product.pricing.currency)}</span>
            </li>
          </ul>
        </div>

        {!isOwner && (
          <form onSubmit={handleBook} className="space-y-4 rounded-xl border border-line p-5">
            <h2 className="font-semibold">Request rental</h2>
            <Alert>{bookingError || quoteError}</Alert>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="book-start" className="block text-xs font-medium text-stone">Start date</label>
                <input
                  id="book-start"
                  type="date"
                  required
                  className="input mt-1"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="book-end" className="block text-xs font-medium text-stone">End date</label>
                <input
                  id="book-end"
                  type="date"
                  required
                  className="input mt-1"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            {availableUnits.length > 1 && (
              <div>
                <label htmlFor="book-unit" className="block text-xs font-medium text-stone">Pricing rate</label>
                <select id="book-unit" className="input mt-1" value={unit} onChange={(e) => setUnit(e.target.value)}>
                  {availableUnits.map(([, label, unitKey]) => (
                    <option key={unitKey} value={unitKey}>{label}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="book-note" className="block text-xs font-medium text-stone">Message to owner (optional)</label>
              <textarea
                id="book-note"
                rows="2"
                className="input mt-1"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Pickup time or questions"
              />
            </div>

            {quoting && <p className="text-xs text-stone">Calculating verified price...</p>}

            {quote && (
              <dl className="space-y-2 rounded-lg bg-mist p-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-stone">
                    {formatMoney(quote.rate, quote.currency)} × {quote.units} {quote.unit}{quote.units > 1 ? 's' : ''}
                  </dt>
                  <dd className="font-medium">{formatMoney(quote.subtotal, quote.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone">Service fee (5%)</dt>
                  <dd className="font-medium">{formatMoney(quote.serviceFee, quote.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone">Refundable security deposit</dt>
                  <dd className="font-medium">{formatMoney(quote.securityDeposit, quote.currency)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2 font-bold">
                  <dt>Total estimated</dt>
                  <dd>{formatMoney(quote.total, quote.currency)}</dd>
                </div>
              </dl>
            )}

            <button
              type="submit"
              disabled={bookingSubmitting || quoting || !quote}
              className="btn-primary w-full"
            >
              {bookingSubmitting ? 'Submitting request...' : isAuthenticated ? 'Request booking' : 'Log in to book'}
            </button>
          </form>
        )}

        <div className="rounded-xl border border-line p-5">
          <h2 className="font-semibold">Listed by</h2>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium">
            {product.owner?.name}
            {product.owner?.ownerVerified && <BadgeCheck className="h-4 w-4 text-cobalt" aria-label="Verified owner" />}
          </p>
          {product.ownerRating && (
            <p className="mt-1 text-xs text-stone">
              Owner rating: {product.ownerRating.count > 0 ? `${product.ownerRating.average.toFixed(1)} (${product.ownerRating.count} reviews)` : 'No ratings yet'}
            </p>
          )}
          {!isOwner && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={handleMessageOwner} className="btn-secondary flex-1 text-xs">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Message owner
              </button>
              {isAuthenticated && (
                <button type="button" onClick={() => setReportOpen((v) => !v)} className="btn-secondary px-3 text-xs">
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  Report
                </button>
              )}
            </div>
          )}
          {reportFeedback && <p className="mt-3 text-xs text-cobalt">{reportFeedback}</p>}
          {reportOpen && (
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-3 border-t border-line pt-4">
              <select className="input text-xs" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                <option value="misleading">Misleading information</option>
                <option value="prohibited">Prohibited item</option>
                <option value="damaged">Damaged or unsafe</option>
                <option value="pricing">Pricing issue</option>
                <option value="spam">Spam</option>
                <option value="other">Other</option>
              </select>
              <textarea
                rows="2"
                required
                minLength={10}
                className="input text-xs"
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Describe the issue (min 10 chars)"
              />
              <button type="submit" className="btn-primary w-full py-2 text-xs">Submit report</button>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
