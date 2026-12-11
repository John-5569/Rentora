const currencyFormatters = new Map();

export const formatMoney = (amount, currency = 'INR') => {
  if (!currencyFormatters.has(currency)) {
    currencyFormatters.set(currency, new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }));
  }
  return currencyFormatters.get(currency).format(amount ?? 0);
};

export const formatCondition = (condition = '') =>
  condition.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase());

export const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatDateTime = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatStatusLabel = (status = '') =>
  status.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase());
