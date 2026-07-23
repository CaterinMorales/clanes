import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveUser,
  fetchCurrentUser,
  fetchPendingUsers,
  rejectUser,
} from '../../features/users/api';
import type { User } from '../../types/user';
import { DataTable } from '../../components/DataTable/DataTable';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { clearToken } from '../../lib/session';
import { ApiError } from '../../lib/api';
import { Link, useNavigate } from 'react-router-dom';
import styles from './PendingUsersPage.module.scss';

export function PendingUsersPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const currentUserQuery = useQuery({
    queryKey: ['me'],
    queryFn: fetchCurrentUser,
    retry: false,
  });

  const pendingUsersQuery = useQuery({
    queryKey: ['pending-users'],
    queryFn: fetchPendingUsers,
    retry: false,
    enabled: currentUserQuery.isSuccess,
  });

  const approveMutation = useMutation({
    mutationFn: approveUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pending-users'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pending-users'] });
    },
  });

  function handleLogout() {
    clearToken();
    navigate('/', { replace: true });
  }

  const authError =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 401;
  const forbidden =
    (currentUserQuery.error instanceof ApiError &&
      currentUserQuery.error.status === 403) ||
    (pendingUsersQuery.error instanceof ApiError &&
      pendingUsersQuery.error.status === 403);

  if (authError) {
    clearToken();
    return <p className={styles.message}>Tu sesión expiró, volvé a loguearte.</p>;
  }

  const columns: ColumnDef<User, unknown>[] = [
    { accessorKey: 'nombre', header: 'Nombre' },
    { accessorKey: 'email', header: 'Correo' },
    {
      accessorKey: 'createdAt',
      header: 'Solicitado',
      cell: ({ getValue }) =>
        new Date(getValue<string>()).toLocaleDateString('es-AR'),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      cell: ({ row }) => (
        <div className={styles.actions}>
          <ConfirmDialog
            trigger={<button type="button">Aprobar</button>}
            title="Aprobar ingreso"
            description={`¿Confirmás aprobar el ingreso de ${row.original.nombre} al clan?`}
            confirmLabel="Aprobar"
            onConfirm={() => approveMutation.mutate(row.original.id)}
          />
          <ConfirmDialog
            trigger={<button type="button">Rechazar</button>}
            title="Rechazar ingreso"
            description={`¿Confirmás rechazar el ingreso de ${row.original.nombre} al clan?`}
            confirmLabel="Rechazar"
            variant="danger"
            onConfirm={() => rejectMutation.mutate(row.original.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Solicitudes de ingreso</h1>
        <div className={styles.headerActions}>
          <Link to="/jugadores">Jugadores del clan</Link>
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      {forbidden && (
        <p className={styles.message}>
          Tu cuenta no tiene permisos de administrador para ver esta pantalla.
        </p>
      )}

      {!forbidden && pendingUsersQuery.data && (
        <DataTable
          data={pendingUsersQuery.data}
          columns={columns}
          fileName="solicitudes-pendientes"
          emptyMessage="No hay solicitudes de ingreso pendientes."
        />
      )}
    </div>
  );
}
