import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../utils/errors.js';
import Alert from '../components/Alert.jsx';
import FormField from '../components/FormField.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authService.forgotPassword({ email });
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Reset password</h1>
      <p className="mt-2 text-sm text-stone">Enter your account email and we will send a password reset link.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <Alert>{error}</Alert>
        <Alert type="success">
          {sent ? 'If an active account exists for this email, a password reset link has been generated.' : ''}
        </Alert>
        <FormField label="Email" htmlFor="reset-email">
          <input
            id="reset-email"
            type="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
      <p className="mt-6 text-sm text-stone">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-cobalt hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
