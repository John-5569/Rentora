import { formatStatusLabel } from '../utils/format.js';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-cobalt-soft text-cobalt border-cobalt/20',
  payment_pending: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  active: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  completed: 'bg-mist text-ink border-line',
  cancelled: 'bg-mist text-stone border-line',
  rejected: 'bg-red-50 text-danger border-red-200',
  disputed: 'bg-red-50 text-danger border-red-200',
  suspended: 'bg-red-50 text-danger border-red-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  succeeded: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  unpaid: 'bg-amber-50 text-amber-800 border-amber-200',
  requires_payment: 'bg-amber-50 text-amber-800 border-amber-200',
  refunded: 'bg-mist text-stone border-line',
  partially_refunded: 'bg-amber-50 text-amber-800 border-amber-200',
  failed: 'bg-red-50 text-danger border-red-200',
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  under_review: 'bg-cobalt-soft text-cobalt border-cobalt/20',
  reviewed: 'bg-cobalt-soft text-cobalt border-cobalt/20',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  action_taken: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  dismissed: 'bg-mist text-stone border-line'
};

export default function StatusBadge({ status }) {
  const tone = STATUS_STYLES[status] || 'bg-mist text-stone border-line';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
      {formatStatusLabel(status)}
    </span>
  );
}
