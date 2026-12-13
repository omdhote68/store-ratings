import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Field } from '../components/Field';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import * as rules from '../lib/rules';
import { User } from '../lib/types';

const schema = z.object({ email: rules.email, password: z.string().min(1, 'Enter your password') });

export default function Login() {
  const { setUser } = useAuth();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const submit = handleSubmit(async (values) => {
    setError('');
    try {
      setUser(await api<User>('/auth/login', { method: 'POST', body: values }));
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h1>Log in</h1>
      {error && <p className="alert" role="alert">{error}</p>}
      <Field label="Email" type="email" autoComplete="email" {...register('email')} error={formState.errors.email?.message} />
      <Field label="Password" type="password" autoComplete="current-password" {...register('password')} error={formState.errors.password?.message} />
      <button disabled={formState.isSubmitting}>Log in</button>
      <p>
        New here? <Link to="/signup">Create an account</Link>
      </p>
    </form>
  );
}
