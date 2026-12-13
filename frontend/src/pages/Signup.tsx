import { Link } from 'react-router-dom';
import { UserForm } from '../components/UserForm';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { User } from '../lib/types';

export default function Signup() {
  const { setUser } = useAuth();
  return (
    <div className="card narrow">
      <h1>Create an account</h1>
      <UserForm submitLabel="Sign up" onSubmit={async (values) => setUser(await api<User>('/auth/signup', { method: 'POST', body: values }))} />
      <p>
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
