const styles = {
  error: 'border-danger/30 bg-red-50 text-danger',
  success: 'border-green-600/30 bg-green-50 text-green-800'
};

export default function Alert({ type = 'error', children }) {
  if (!children) return null;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2.5 text-sm ${styles[type]}`}>
      {children}
    </div>
  );
}
