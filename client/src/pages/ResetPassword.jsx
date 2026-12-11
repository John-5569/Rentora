import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../utils/errors.js';
import Alert from '../components/Alert.jsx';
import FormField from '../components/FormField.jsx';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authService.resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <Alert>{error}</Alert>
        <Alert type="success">{done ? 'Your password has been updated. You can now log in.' : ''}</Alert>
        <FormField label="Reset token" htmlFor="token">
          <input id="token" required className="input" value={token} onChange={(e) => setToken(e.target.value)} />
        </FormField>
        <FormField label="New password" htmlFor="new-password">
          <input
            id="new-password"
            type="password"
            required
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Updating...' : 'Reset password'}
        </button>
      </form>
      <p className="mt-6 text-sm text-stone">
        <Link to="/login" className="font-semibold text-cobalt hover:underline">
          Proceed to log in
        </Link>
      </p>
    </div>
  );
}
