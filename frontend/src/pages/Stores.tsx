import { useState } from 'react';
import { DataTable } from '../components/DataTable';
import { Filters } from '../components/Filters';
import { Average, RatingInput } from '../components/Stars';
import { api, errorMessage } from '../lib/api';
import { Page } from '../lib/types';
import { useList } from '../lib/useList';

interface Store {
  id: number;
  name: string;
  address: string;
  rating: number | null;
  myRating: number | null;
}

export default function Stores() {
  const list = useList<Page<Store>>('/stores', 'name');
  const [busy, setBusy] = useState<number | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function rate(store: Store, value: number) {
    setBusy(store.id);
    setResult(null);
    try {
      await api(`/stores/${store.id}/rating`, { method: 'PUT', body: { value } });
      setResult({ ok: true, text: `Saved your rating of ${value} for ${store.name}.` });
      list.reload();
    } catch (e) {
      setResult({ ok: false, text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <h1>Stores</h1>
      <Filters
        value={list.filter}
        onChange={list.set}
        fields={[
          { key: 'name', label: 'Search by name' },
          { key: 'address', label: 'Search by address' },
        ]}
      />
      {result && <p className={result.ok ? 'success' : 'alert'} role="status">{result.text}</p>}
      {list.error && <p className="alert" role="alert">{list.error}</p>}
      <DataTable
        page={list.data}
        rowKey={(s) => s.id}
        sortBy={list.sortBy}
        order={list.order}
        onSort={list.toggleSort}
        onPage={(p) => list.set({ page: String(p) })}
        empty="No stores match your search."
        columns={[
          { header: 'Store name', sortKey: 'name', render: (s) => s.name },
          { header: 'Address', sortKey: 'address', render: (s) => s.address },
          { header: 'Overall rating', sortKey: 'rating', render: (s) => <Average value={s.rating} /> },
          {
            header: 'Your rating',
            sortKey: 'myRating',
            render: (s) => <RatingInput value={s.myRating} label={`Your rating for ${s.name}`} busy={busy === s.id} onRate={(v) => rate(s, v)} />,
          },
        ]}
      />
    </>
  );
}
