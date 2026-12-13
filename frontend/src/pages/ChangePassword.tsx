import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Field } from '../components/Field';
import { api, errorMessage } from '../lib/api';
import * as rules from '../lib/rules';

const schema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: rules.password, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export default function ChangePassword() {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const { register, handleSubmit, reset, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const { errors } = formState;

  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setResult(null);
    try {
      await api('/auth/password', { method: 'PATCH', body: { currentPassword, newPassword } });
      reset();
      setResult({ ok: true, text: 'Password updated.' });
    } catch (e) {
      setResult({ ok: false, text: errorMessage(e) });
    }
  });

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h1>Change password</h1>
      {result && <p className={result.ok ? 'success' : 'alert'} role="status">{result.text}</p>}
      <Field label="Current password" type="password" autoComplete="current-password" {...register('currentPassword')} error={errors.currentPassword?.message} />
      <Field label="New password" type="password" autoComplete="new-password" hint={rules.HINTS.password} {...register('newPassword')} error={errors.newPassword?.message} />
      <Field label="Confirm new password" type="password" autoComplete="new-password" {...register('confirm')} error={errors.confirm?.message} />
      <button disabled={formState.isSubmitting}>Update password</button>
    </form>
  );
}
