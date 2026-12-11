import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CreditCard, MessageSquare, ShieldAlert, Star } from 'lucide-react';
import { bookingService } from '../services/bookingService.js';
import { paymentService } from '../services/paymentService.js';
import { socialService } from '../services/socialService.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDate, formatDateTime, formatMoney } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import StatusBadge from '../components/StatusBadge.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function BookingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reloadTick, setReloadTick] = useState(0);

  const { data: booking, loading, error } = useAsync(() => bookingService.getOne(id), [id, reloadTick]);

  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  const [paymentIntent, setPaymentIntent] = useState(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [disputeReason, setDisputeReason] = useState('damage');
  const [disputeDescription, setDisputeDescription] = useState('');

  const refresh = () => setReloadTick((c) => c + 1);

  if (loading) return <Spinner label="Loading booking details" />;
  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Booking unavailable</h1>
        <p className="mt-2 text-sm text-stone">{getErrorMessage(error)}</p>
        <Link to="/customer/dashboard" className="btn-primary mt-5">Back to dashboard</Link>
      </div>
    );
  }

  const userId = String(user?.id || user?._id);
  const isCustomer = String(booking.customer?.id || booking.customer?._id) === userId;
  const isOwner = String(booking.owner?.id || booking.owner?._id) === userId;

  const runAction = async (fn, message) => {
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await fn();
      setActionSuccess(message);
      refresh();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStartPayment = async () => {
    setActionError('');
    setBusy(true);
    try {
      const intent = await paymentService.createIntent(booking.id);
      setPaymentIntent(intent);
      refresh();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmMock = async () => {
    await runAction(
      () => paymentService.confirmMock({ paymentId: paymentIntent.payment.id, bookingId: booking.id }),
      'Payment confirmed! Your rental dates are now reserved.'
    );
    setPaymentIntent(null);
  };

  const handleMessageOther = async () => {
    const recipientId = isCustomer
      ? booking.owner?.id || booking.owner?._id
      : booking.customer?.id || booking.customer?._id;
    const conv = await socialService.startConversation({
      recipientId,
      productId: booking.product?.id || booking.product?._id
    });
    navigate(`/messages/${conv.id}`);
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await socialService.submitReview({ bookingId: booking.id, rating, comment: reviewComment });
      setReviewSubmitted(true);
      setActionSuccess('Thank you! Your review has been published.');
      refresh();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDisputeSubmit = async (event) => {
    event.preventDefault();
    await runAction(
      () => socialService.createDispute({ bookingId: booking.id, reason: disputeReason, description: disputeDescription }),
      'Dispute opened and flagged for admin review.'
    );
  };

  const canCancel = ['pending', 'approved', 'payment_pending', 'confirmed'].includes(booking.status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone">Booking #{booking.id.slice(-6)}</p>
          <h1 className="mt-1 text-3xl font-bold">{booking.product?.title || 'Rental Booking'}</h1>
          <p className="mt-1 text-sm text-stone">
            {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={booking.status} />
          <StatusBadge status={booking.paymentStatus} />
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <Alert>{actionError}</Alert>
        <Alert type="success">{actionSuccess}</Alert>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-xl border border-line p-5">
            <h2 className="font-semibold">Participants</h2>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg bg-mist/60 p-3">
                <p className="text-xs text-stone">Customer</p>
                <p className="font-semibold">{booking.customer?.name}</p>
              </div>
              <div className="rounded-lg bg-mist/60 p-3">
                <p className="text-xs text-stone">Owner</p>
                <p className="font-semibold">{booking.owner?.name}</p>
              </div>
            </div>
            {(isCustomer || isOwner) && (
              <button type="button" onClick={handleMessageOther} className="btn-secondary mt-4 text-xs">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Message {isCustomer ? 'owner' : 'customer'}
              </button>
            )}
          </div>

          {isCustomer && ['approved', 'payment_pending'].includes(booking.status) && booking.paymentStatus !== 'paid' && (
            <div className="rounded-xl border border-cobalt/30 bg-cobalt-soft/30 p-5">
              <h2 className="flex items-center gap-2 font-semibold text-ink">
                <CreditCard className="h-5 w-5 text-cobalt" aria-hidden="true" />
                Complete payment to confirm booking
              </h2>
              <p className="mt-1 text-sm text-stone">
                Total due: <span className="font-semibold text-ink">{formatMoney(booking.pricing.total, booking.pricing.currency)}</span> (includes refundable deposit).
              </p>
              {!paymentIntent ? (
                <button type="button" disabled={busy} onClick={handleStartPayment} className="btn-primary mt-4">
                  {busy ? 'Preparing checkout...' : 'Proceed to payment'}
                </button>
              ) : paymentIntent.isMockMode ? (
                <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Development Mock Payment Mode</p>
                  <p className="mt-1 text-sm text-amber-900">
                    No real card is charged. Confirming below simulates a verified payment webhook for testing.
                  </p>
                  <button type="button" disabled={busy} onClick={handleConfirmMock} className="btn-primary mt-3">
                    {busy ? 'Confirming...' : `Simulate payment (${formatMoney(booking.pricing.total, booking.pricing.currency)})`}
                  </button>
                </div>
              ) : (
                <div className="mt-4 rounded-lg border border-line bg-white p-4 text-sm">
                  <p className="font-semibold">Stripe PaymentIntent created</p>
                  <p className="mt-1 text-xs text-stone">
                    Payment ID: <code>{paymentIntent.payment.providerPaymentId}</code>. Webhook confirmation updates booking status automatically.
                  </p>
                </div>
              )}
            </div>
          )}

          {isOwner && booking.status === 'pending' && (
            <div className="rounded-xl border border-line p-5">
              <h2 className="font-semibold">Respond to booking request</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => bookingService.approve(booking.id), 'Booking approved. Customer can now pay.')}
                  className="btn-primary"
                >
                  Approve request
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Reason for declining (min 3 chars)"
                  className="input flex-1"
                />
                <button
                  type="button"
                  disabled={busy || rejectReason.trim().length < 3}
                  onClick={() => runAction(() => bookingService.reject(booking.id, { reason: rejectReason }), 'Booking declined.')}
                  className="btn-secondary text-danger"
                >
                  Reject
                </button>
              </div>
            </div>
          )}

          {isOwner && ['confirmed', 'active'].includes(booking.status) && (
            <div className="rounded-xl border border-line p-5">
              <h2 className="font-semibold">
                {booking.status === 'confirmed' ? 'Record handover' : 'Record product return'}
              </h2>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={booking.status === 'confirmed' ? 'Handover condition note (optional)' : 'Return inspection note (optional)'}
                className="input mt-3"
              />
              {booking.status === 'confirmed' ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => bookingService.handover(booking.id, { note: noteInput || undefined }), 'Handover recorded. Rental is now active.')}
                  className="btn-primary mt-3"
                >
                  Mark handed over
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => bookingService.completeReturn(booking.id, { note: noteInput || undefined }), 'Return recorded and rental completed.')}
                  className="btn-primary mt-3"
                >
                  Mark returned & complete
                </button>
              )}
            </div>
          )}

          {canCancel && (isCustomer || isOwner) && (
            <div className="rounded-xl border border-line p-5">
              <h2 className="font-semibold">Cancel booking</h2>
              <p className="mt-1 text-xs text-stone">
                Paid bookings follow the cancellation refund policy (100% if 48h+ before start, 50% rental + full deposit 24–48h, deposit only under 24h; 100% if cancelled by owner).
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => bookingService.cancel(booking.id, { reason: 'Cancelled from booking details' }), 'Booking cancelled.')}
                className="btn-secondary mt-3 text-danger"
              >
                Cancel booking
              </button>
            </div>
          )}

          {isCustomer && booking.status === 'completed' && !reviewSubmitted && (
            <form onSubmit={handleReviewSubmit} className="space-y-3 rounded-xl border border-line p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Star className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Submit a review
              </h2>
              <select className="input w-40" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>
                ))}
              </select>
              <textarea
                rows="3"
                className="input"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with the product and owner"
              />
              <button type="submit" disabled={busy} className="btn-primary">Submit review</button>
            </form>
          )}

          {(isCustomer || isOwner) && ['confirmed', 'active', 'completed'].includes(booking.status) && (
            <form onSubmit={handleDisputeSubmit} className="space-y-3 rounded-xl border border-line p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="h-5 w-5 text-danger" aria-hidden="true" />
                Report a dispute
              </h2>
              <select className="input" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)}>
                <option value="damage">Item damaged</option>
                <option value="not_returned">Item not returned</option>
                <option value="not_as_described">Not as described</option>
                <option value="late_return">Late return</option>
                <option value="payment">Payment issue</option>
                <option value="other">Other</option>
              </select>
              <textarea
                rows="3"
                required
                minLength={10}
                className="input"
                value={disputeDescription}
                onChange={(e) => setDisputeDescription(e.target.value)}
                placeholder="Describe the dispute in detail (min 10 characters)"
              />
              <button type="submit" disabled={busy} className="btn-secondary text-danger">Open dispute</button>
            </form>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-xl border border-line p-5">
            <h2 className="font-semibold">Price breakdown</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone">
                  {formatMoney(booking.pricing.rate, booking.pricing.currency)} × {booking.pricing.units} {booking.pricing.unit}
                </dt>
                <dd>{formatMoney(booking.pricing.subtotal, booking.pricing.currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone">Service fee</dt>
                <dd>{formatMoney(booking.pricing.serviceFee, booking.pricing.currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone">Security deposit</dt>
                <dd>{formatMoney(booking.pricing.securityDeposit, booking.pricing.currency)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 font-bold">
                <dt>Total</dt>
                <dd>{formatMoney(booking.pricing.total, booking.pricing.currency)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-line p-5">
            <h2 className="font-semibold">Timeline</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {(booking.statusHistory || []).map((entry, idx) => (
                <li key={idx} className="border-l-2 border-cobalt/40 pl-3">
                  <p className="font-semibold capitalize">{entry.status.replace('_', ' ')}</p>
                  {entry.note && <p className="text-xs text-stone">{entry.note}</p>}
                  <p className="text-xs text-stone">{formatDateTime(entry.at)}</p>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
