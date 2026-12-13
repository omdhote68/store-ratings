import { DataTable } from '../components/DataTable';
import { Average } from '../components/Stars';
import { Page } from '../lib/types';
import { useList } from '../lib/useList';

interface Rater {
  userId: number;
  name: string;
  email: string;
  address: string;
  rating: number;
  date: string;
}

interface Dashboard {
  store: { id: number; name: string } | null;
  averageRating: number | null;
  raters: Page<Rater>;
}

export default function OwnerDashboard() {
  const list = useList<Dashboard>('/owner/dashboard', 'name');
  const { data } = list;

  if (list.error) return <p className="alert" role="alert">{list.error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  if (!data.store) {
    return (
      <>
        <h1>Dashboard</h1>
        <p>No store is assigned to your account yet. Ask an administrator to add one.</p>
      </>
    );
  }

  return (
    <>
      <h1>{data.store.name}</h1>
      <div className="stats">
        <div className="card">
          <span>Average rating</span>
          <strong><Average value={data.averageRating} /></strong>
        </div>
        <div className="card">
          <span>Ratings received</span>
          <strong>{data.raters.total}</strong>
        </div>
      </div>
      <h2>Users who rated your store</h2>
      <DataTable
        page={data.raters}
        rowKey={(r) => r.userId}
        sortBy={list.sortBy}
        order={list.order}
        onSort={list.toggleSort}
        onPage={(p) => list.set({ page: String(p) })}
        empty="No ratings yet."
        columns={[
          { header: 'Name', sortKey: 'name', render: (r) => r.name },
          { header: 'Email', sortKey: 'email', render: (r) => r.email },
          { header: 'Address', sortKey: 'address', render: (r) => r.address },
          { header: 'Rating', sortKey: 'rating', render: (r) => <Average value={r.rating} /> },
          { header: 'Last updated', sortKey: 'date', render: (r) => new Date(r.date).toLocaleDateString() },
        ]}
      />
    </>
  );
}
