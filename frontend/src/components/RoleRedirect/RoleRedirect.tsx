import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchCurrentUser } from '../../features/users/api';
import { clearToken } from '../../lib/session';
import { PendingApprovalNotice } from '../PendingApprovalNotice/PendingApprovalNotice';

export function RoleRedirect() {
  const { data, isError, isPending } = useQuery({
    queryKey: ['me'],
    queryFn: fetchCurrentUser,
    retry: false,
  });

  if (isPending) {
    return null;
  }

  if (isError || !data) {
    clearToken();
    return <Navigate to="/" replace />;
  }

  if (data.estado === 'PENDIENTE') {
    return <PendingApprovalNotice />;
  }

  return <Navigate to="/inicio" replace />;
}
