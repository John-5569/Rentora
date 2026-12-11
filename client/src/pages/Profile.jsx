import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { profileSchema } from '../validators/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../utils/errors.js';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [serverError, setServerError] = useState('');
  const [saved, setSaved] = useState(false);
  const [upgrading, setUpgrading] = useState(false);

  const [city, setCity] = useState(user.address?.city || '');
  const [stateName, setStateName] = useState(user.address?.state || '');
  const [line1, setLine1] = useState(user.address?.line1 || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, phone: user.phone || '' }
  });

  const onSubmit = async (values) => {
    setServerError('');
    setSaved(false);
    try {
      const payload = {
        name: values.name,
        address: {
          line1: line1.trim() || undefined,
          city: city.trim() || undefined,
          state: stateName.trim() || undefined
        }
      };
      if (values.phone) payload.phone = values.phone;
      const data = await authService.updateProfile(payload);
      setUser(data.user);
      setSaved(true);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const becomeOwner = async () => {
    setServerError('');
    setUpgrading(true);
    try {
      const data = await authService.updateProfile({ addOwnerRole: true });
      setUser(data.user);
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setUpgrading(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPwError('');
    setPwMessage('');
    setChangingPw(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setPwMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      setPwError(getErrorMessage(error));
    } finally {
      setChangingPw(false);
    }
  };

  const isOwner = user.roles.includes('owner');

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="text-3xl font-bold">Your profile</h1>
      <p className="mt-1 text-sm text-stone">{user.email} • Roles: {user.roles.join(', ')}</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <Alert>{serverError}</Alert>
        <Alert type="success">{saved ? 'Profile saved' : ''}</Alert>
        <FormField label="Full name" htmlFor="name" error={errors.name?.message}>
          <input id="name" className="input" {...register('name')} />
        </FormField>
        <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
          <input id="phone" type="tel" className="input" {...register('phone')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Street address" htmlFor="addr-line1">
            <input id="addr-line1" className="input" value={line1} onChange={(e) => setLine1(e.target.value)} />
          </FormField>
          <FormField label="City" htmlFor="addr-city">
            <input id="addr-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} />
          </FormField>
          <FormField label="State" htmlFor="addr-state">
            <input id="addr-state" className="input" value={stateName} onChange={(e) => setStateName(e.target.value)} />
          </FormField>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Saving' : 'Save changes'}
        </button>
      </form>

      <div className="mt-10 border-t border-line pt-8">
        <h2 className="text-lg font-semibold">Listing products</h2>
        {isOwner ? (
          <p className="mt-2 text-sm text-stone">
            Your account has owner access{user.ownerVerified ? ' (Verified Owner)' : ''}. You can list and manage products from the Owner Dashboard.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-stone">Turn on owner access to list products and earn from rentals.</p>
            <button type="button" onClick={becomeOwner} disabled={upgrading} className="btn-secondary mt-4">
              {upgrading ? 'Enabling' : 'Enable owner access'}
            </button>
          </>
        )}
      </div>

      <form onSubmit={handlePasswordChange} className="mt-10 space-y-4 border-t border-line pt-8">
        <h2 className="text-lg font-semibold">Change password</h2>
        <Alert>{pwError}</Alert>
        <Alert type="success">{pwMessage}</Alert>
        <FormField label="Current password" htmlFor="curr-pw">
          <input id="curr-pw" type="password" required className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </FormField>
        <FormField label="New password" htmlFor="new-pw">
          <input id="new-pw" type="password" required className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </FormField>
        <button type="submit" disabled={changingPw} className="btn-secondary">
          {changingPw ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </div>
  );
}
