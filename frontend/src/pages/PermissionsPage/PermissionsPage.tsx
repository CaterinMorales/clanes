import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchPermissions,
  setRolePermission,
} from '../../features/permissions/api';
import type { Permission } from '../../features/permissions/api';
import type { Role } from '../../types/user';
import { DataTable } from '../../components/DataTable/DataTable';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { clearToken } from '../../lib/session';
import { ApiError } from '../../lib/api';
import { isSuperAdmin } from '../../lib/roles';
import styles from './PermissionsPage.module.scss';

const ROLES_CONFIGURABLES: Role[] = ['ADMIN', 'JUGADOR'];
const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  JUGADOR: 'Jugador',
};

export function PermissionsPage() {
  const queryClient = useQueryClient();
  const currentUserQuery = useCurrentUser();

  const permissionsQuery = useQuery({
    queryKey: ['permissions'],
    queryFn: fetchPermissions,
    retry: false,
    enabled: currentUserQuery.isSuccess,
  });

  const toggleMutation = useMutation({
    mutationFn: ({
      id,
      role,
      habilitado,
    }: {
      id: string;
      role: Role;
      habilitado: boolean;
    }) => setRolePermission(id, role, habilitado),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
  });

  const authError =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 401;
  const forbidden =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 403;

  if (authError) {
    clearToken();
    return <p className={styles.message}>Tu sesión expiró, volvé a loguearte.</p>;
  }

  if (forbidden || !isSuperAdmin(currentUserQuery.data?.rol)) {
    return (
      <p className={styles.message}>
        Esta pantalla es exclusiva de super administradores.
      </p>
    );
  }

  const columns: ColumnDef<Permission, unknown>[] = [
    { accessorKey: 'etiqueta', header: 'Acción' },
    {
      accessorKey: 'descripcion',
      header: 'Detalle',
      cell: ({ row }) => row.original.descripcion ?? '—',
    },
    ...ROLES_CONFIGURABLES.map(
      (role): ColumnDef<Permission, unknown> => ({
        id: role,
        header: ROLE_LABELS[role],
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={row.original.roles.includes(role)}
            onChange={(event) =>
              toggleMutation.mutate({
                id: row.original.id,
                role,
                habilitado: event.target.checked,
              })
            }
          />
        ),
      }),
    ),
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Gestión de permisos</h1>
        <p className={styles.subtitle}>
          Activá o restringí qué rol puede realizar cada acción del sistema.
        </p>
      </header>

      {permissionsQuery.data && (
        <DataTable
          data={permissionsQuery.data}
          columns={columns}
          fileName="permisos"
          emptyMessage="No hay permisos configurados."
        />
      )}
    </div>
  );
}
