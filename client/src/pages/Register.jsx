import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '../validators/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';

export default function Register() {
  const { register: signUp, user } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(registerSchema), defaultValues: { wantsToList: false } });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async ({ wantsToList, ...values }) => {
    setServerError('');
    try {
      await signUp({ ...values, roles: wantsToList ? ['customer', 'owner'] : ['customer'] });
      navigate('/', { replace: true });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field, { message }));
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <Alert>{serverError}</Alert>
        <FormField label="Full name" htmlFor="name" error={errors.name?.message}>
          <input id="name" autoComplete="name" className="input" {...register('name')} />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="new-password" className="input" {...register('password')} />
        </FormField>
        <label className="flex items-start gap-3 text-sm text-stone">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-line accent-cobalt" {...register('wantsToList')} />
          I also want to list my own products for rent
        </label>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Creating account' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-sm text-stone">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-cobalt hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
