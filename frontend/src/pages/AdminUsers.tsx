import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../components/DataTable';
import { Filters } from '../components/Filters';
import { UserForm } from '../components/UserForm';
import { api } from '../lib/api';
import { Page, ROLE_LABELS, User } from '../lib/types';
import { useList } from '../lib/useList';

export default function AdminUsers() {
  const list = useList<Page<User>>('/admin/users', 'name');
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');

  return (
    <>
      <div className="title">
        <h1>Users</h1>
        <button onClick={() => { setAdding(!adding); setNotice(''); }}>{adding ? 'Cancel' : 'Add user'}</button>
      </div>
      {notice && <p className="success" role="status">{notice}</p>}
      {adding && (
        <div className="card narrow">
          <h2>Add user</h2>
          <UserForm
            withRole
            submitLabel="Create user"
            onSubmit={async (values) => {
              await api('/admin/users', { method: 'POST', body: values });
              setAdding(false);
              setNotice(`Added ${values.name.trim()}.`);
              list.reload();
            }}
          />
        </div>
      )}
      <Filters
        value={list.filter}
        onChange={list.set}
        fields={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'address', label: 'Address' },
          { key: 'role', label: 'Role', options: ROLE_LABELS },
        ]}
      />
      {list.error && <p className="alert" role="alert">{list.error}</p>}
      <DataTable
        page={list.data}
        rowKey={(u) => u.id}
        sortBy={list.sortBy}
        order={list.order}
        onSort={list.toggleSort}
        onPage={(p) => list.set({ page: String(p) })}
        empty="No users match these filters."
        columns={[
          { header: 'Name', sortKey: 'name', render: (u) => <Link to={`/admin/users/${u.id}`}>{u.name}</Link> },
          { header: 'Email', sortKey: 'email', render: (u) => u.email },
          { header: 'Address', sortKey: 'address', render: (u) => u.address },
          { header: 'Role', sortKey: 'role', render: (u) => <span className="badge">{ROLE_LABELS[u.role]}</span> },
        ]}
      />
    </>
  );
}
