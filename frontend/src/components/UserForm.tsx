import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../lib/api';
import * as rules from '../lib/rules';
import { Role, ROLE_LABELS } from '../lib/types';
import { Field } from './Field';

const signupSchema = z.object({
  name: rules.accountName,
  email: rules.email,
  address: rules.address,
  password: rules.password,
  role: z.enum(['ADMIN', 'USER', 'STORE_OWNER']).optional(),
});
const adminSchema = signupSchema.extend({ name: rules.name });
type Values = z.infer<typeof signupSchema>;

interface Props {
  submitLabel: string;
  withRole?: boolean;
  onSubmit: (values: Values) => Promise<void>;
}

/** Used by public sign-up and by the administrator's "add user". */
export function UserForm({ submitLabel, withRole, onSubmit }: Props) {
  const [error, setError] = useState('');
  const schema = withRole ? adminSchema : signupSchema;
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: withRole ? { role: 'USER' as Role } : {},
  });
  const { errors } = formState;

  const submit = handleSubmit(async (values) => {
    setError('');
    try {
      await onSubmit(values);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      {error && <p className="alert" role="alert">{error}</p>}
      <Field label="Name" hint={withRole ? rules.HINTS.name : undefined} autoComplete="off" {...register('name')} error={errors.name?.message} />
      <Field label="Email" type="email" autoComplete="off" {...register('email')} error={errors.email?.message} />
      <Field label="Address" multiline hint={rules.HINTS.address} {...register('address')} error={errors.address?.message} />
      <Field label="Password" type="password" autoComplete="new-password" hint={rules.HINTS.password} {...register('password')} error={errors.password?.message} />
      {withRole && (
        <div className="field">
          <label htmlFor="role">Role</label>
          <select id="role" {...register('role')}>
            {Object.entries(ROLE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}
      <button disabled={formState.isSubmitting}>{submitLabel}</button>
    </form>
  );
}
