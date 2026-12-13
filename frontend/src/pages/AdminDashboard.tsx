import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';

interface Stats {
  users: number;
  stores: number;
  ratings: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Stats>('/admin/stats').then(setStats).catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <>
      <h1>Dashboard</h1>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="stats">
        <Link className="card" to="/admin/users">
          <span>Total users</span>
          <strong>{stats?.users ?? '–'}</strong>
        </Link>
        <Link className="card" to="/admin/stores">
          <span>Total stores</span>
          <strong>{stats?.stores ?? '–'}</strong>
        </Link>
        <div className="card">
          <span>Total ratings</span>
          <strong>{stats?.ratings ?? '–'}</strong>
        </div>
      </div>
    </>
  );
}
