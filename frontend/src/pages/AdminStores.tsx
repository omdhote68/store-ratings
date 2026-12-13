import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { DataTable } from '../components/DataTable';
import { Field } from '../components/Field';
import { Filters } from '../components/Filters';
import { Average } from '../components/Stars';
import { api, errorMessage } from '../lib/api';
import * as rules from '../lib/rules';
import { Page, User } from '../lib/types';
import { useList } from '../lib/useList';

interface Store {
  id: number;
  name: string;
  email: string;
  address: string;
  rating: number | null;
}

const schema = z.object({ name: rules.name, email: rules.email, address: rules.address, ownerId: z.string() });

function StoreForm({ onCreated }: { onCreated: (name: string) => void }) {
  const [owners, setOwners] = useState<User[]>([]);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { ownerId: '' } });
  const { errors } = formState;

  useEffect(() => {
    api<User[]>('/admin/owners/available').then(setOwners).catch((e) => setError(errorMessage(e)));
  }, []);

  const submit = handleSubmit(async ({ ownerId, ...values }) => {
    setError('');
    try {
      await api('/admin/stores', { method: 'POST', body: { ...values, ownerId: ownerId ? Number(ownerId) : undefined } });
      onCreated(values.name);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h2>Add store</h2>
      {error && <p className="alert" role="alert">{error}</p>}
      <Field label="Name" hint={rules.HINTS.name} {...register('name')} error={errors.name?.message} />
      <Field label="Email" type="email" {...register('email')} error={errors.email?.message} />
      <Field label="Address" multiline hint={rules.HINTS.address} {...register('address')} error={errors.address?.message} />
      <div className="field">
        <label htmlFor="owner">Owner (optional)</label>
        <select id="owner" {...register('ownerId')}>
          <option value="">No owner</option>
          {owners.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} ({o.email})
            </option>
          ))}
        </select>
        <small className="muted">Lists store owners without a store. Add one under Users first if needed.</small>
      </div>
      <button disabled={formState.isSubmitting}>Create store</button>
    </form>
  );
}

export default function AdminStores() {
  const list = useList<Page<Store>>('/admin/stores', 'name');
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');

  return (
    <>
      <div className="title">
        <h1>Stores</h1>
        <button onClick={() => { setAdding(!adding); setNotice(''); }}>{adding ? 'Cancel' : 'Add store'}</button>
      </div>
      {notice && <p className="success" role="status">{notice}</p>}
      {adding && (
        <StoreForm
          onCreated={(name) => {
            setAdding(false);
            setNotice(`Added ${name.trim()}.`);
            list.reload();
          }}
        />
      )}
      <Filters
        value={list.filter}
        onChange={list.set}
        fields={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'address', label: 'Address' },
        ]}
      />
      {list.error && <p className="alert" role="alert">{list.error}</p>}
      <DataTable
        page={list.data}
        rowKey={(s) => s.id}
        sortBy={list.sortBy}
        order={list.order}
        onSort={list.toggleSort}
        onPage={(p) => list.set({ page: String(p) })}
        empty="No stores match these filters."
        columns={[
          { header: 'Name', sortKey: 'name', render: (s) => s.name },
          { header: 'Email', sortKey: 'email', render: (s) => s.email },
          { header: 'Address', sortKey: 'address', render: (s) => s.address },
          { header: 'Rating', sortKey: 'rating', render: (s) => <Average value={s.rating} /> },
        ]}
      />
    </>
  );
}
