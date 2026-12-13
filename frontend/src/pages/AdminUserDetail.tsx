import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Average } from '../components/Stars';
import { api, errorMessage } from '../lib/api';
import { ROLE_LABELS, UserDetail } from '../lib/types';

export default function AdminUserDetail() {
  const { id } = useParams();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setUser(null);
    setError('');
    api<UserDetail>(`/admin/users/${encodeURIComponent(id!)}`).then(setUser).catch((e) => setError(errorMessage(e)));
  }, [id]);

  return (
    <>
      <p>
        <Link to="/admin/users">← All users</Link>
      </p>
      {error && <p className="alert" role="alert">{error}</p>}
      {user && (
        <div className="card narrow">
          <h1>{user.name}</h1>
          <dl>
            <dt>Email</dt>
            <dd>{user.email}</dd>
            <dt>Address</dt>
            <dd>{user.address}</dd>
            <dt>Role</dt>
            <dd>{ROLE_LABELS[user.role]}</dd>
            {user.role === 'STORE_OWNER' && (
              <>
                <dt>Store</dt>
                <dd>{user.store?.name ?? <span className="muted">No store assigned</span>}</dd>
                <dt>Rating</dt>
                <dd><Average value={user.rating} /></dd>
              </>
            )}
          </dl>
        </div>
      )}
    </>
  );
}
