import { Navigate, useSearchParams } from 'react-router-dom';
import { getToken, setToken } from '../../lib/session';
import { RoleRedirect } from '../../components/RoleRedirect/RoleRedirect';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (getToken() !== token) {
    setToken(token);
  }

  return <RoleRedirect />;
}
