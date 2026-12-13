import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './lib/auth';
import { Role } from './lib/types';
import AdminDashboard from './pages/AdminDashboard';
import AdminStores from './pages/AdminStores';
import AdminUserDetail from './pages/AdminUserDetail';
import AdminUsers from './pages/AdminUsers';
import ChangePassword from './pages/ChangePassword';
import Login from './pages/Login';
import OwnerDashboard from './pages/OwnerDashboard';
import Signup from './pages/Signup';
import Stores from './pages/Stores';

const HOME: Record<Role, string> = { ADMIN: '/admin', USER: '/stores', STORE_OWNER: '/owner' };

/** Client-side routing only; the API enforces access on every request. */
function Require({ roles }: { roles: Role[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={HOME[user.role]} replace />;
  return <Outlet />;
}

function GuestOnly() {
  const { user } = useAuth();
  return user ? <Navigate to={HOME[user.role]} replace /> : <main><Outlet /></main>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>
      <Route element={<Layout />}>
        <Route element={<Require roles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/users/:id" element={<AdminUserDetail />} />
          <Route path="/admin/stores" element={<AdminStores />} />
        </Route>
        <Route element={<Require roles={['USER']} />}>
          <Route path="/stores" element={<Stores />} />
        </Route>
        <Route element={<Require roles={['STORE_OWNER']} />}>
          <Route path="/owner" element={<OwnerDashboard />} />
        </Route>
        <Route element={<Require roles={['USER', 'STORE_OWNER']} />}>
          <Route path="/password" element={<ChangePassword />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
