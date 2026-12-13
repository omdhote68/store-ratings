import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Role, ROLE_LABELS } from '../lib/types';

const LINKS: Record<Role, [string, string][]> = {
  ADMIN: [
    ['/admin', 'Dashboard'],
    ['/admin/users', 'Users'],
    ['/admin/stores', 'Stores'],
  ],
  USER: [
    ['/stores', 'Stores'],
    ['/password', 'Change password'],
  ],
  STORE_OWNER: [
    ['/owner', 'Dashboard'],
    ['/password', 'Change password'],
  ],
};

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <>
      <header>
        <strong>Store Ratings</strong>
        <nav>
          {LINKS[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/admin'}>
              {label}
            </NavLink>
          ))}
        </nav>
        <span className="who">
          {user.name} <span className="badge">{ROLE_LABELS[user.role]}</span>
        </span>
        <button className="secondary" onClick={() => logout().then(() => navigate('/login'))}>
          Log out
        </button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
