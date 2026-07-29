import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchPlayers, updateShip } from '../../features/players/api';
import {
  activateUser,
  deactivateUser,
  updateUserRole,
} from '../../features/users/api';
import type { PlayerRow } from '../../types/player';
import type { Role } from '../../types/user';
import { DataTable } from '../../components/DataTable/DataTable';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { Alert } from '../../components/Alert/Alert';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { clearToken } from '../../lib/session';
import { ApiError } from '../../lib/api';
import { isAdminOrAbove, isSuperAdmin as isSuperAdminRole } from '../../lib/roles';
import styles from './PlayersPage.module.scss';

const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  JUGADOR: 'Jugador',
};

function RoleCell({
  userId,
  rolActual,
  onConfirm,
}: {
  userId: string;
  rolActual: Role;
  onConfirm: (userId: string, nuevoRol: Role) => void;
}) {
  const [selected, setSelected] = useState<Role>(rolActual);
  const changed = selected !== rolActual;

  return (
    <div className={styles.roleCell}>
      <select
        value={selected}
        onChange={(event) => setSelected(event.target.value as Role)}
      >
        {(Object.keys(ROLE_LABELS) as Role[]).map((rol) => (
          <option key={rol} value={rol}>
            {ROLE_LABELS[rol]}
          </option>
        ))}
      </select>
      {changed && (
        <ConfirmDialog
          trigger={
            <button type="button" className="btn-primary">
              Confirmar
            </button>
          }
          title="Cambiar rol"
          description={`¿Confirmás cambiar el rol de este jugador a "${ROLE_LABELS[selected]}"?`}
          confirmLabel="Cambiar rol"
          onConfirm={() => onConfirm(userId, selected)}
        />
      )}
    </div>
  );
}

export function PlayersPage() {
  const queryClient = useQueryClient();
  const [roleError, setRoleError] = useState<string | null>(null);

  const currentUserQuery = useCurrentUser();

  const playersQuery = useQuery({
    queryKey: ['players'],
    queryFn: fetchPlayers,
    retry: false,
    enabled: currentUserQuery.isSuccess,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof updateShip>[1];
    }) => updateShip(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['players'] });
      void queryClient.invalidateQueries({ queryKey: ['design-pending'] });
      void queryClient.invalidateQueries({ queryKey: ['design-winners'] });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({
      userId,
      activar,
    }: {
      userId: string;
      activar: boolean;
    }) => (activar ? activateUser(userId) : deactivateUser(userId)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['players'] });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, rol }: { userId: string; rol: Role }) =>
      updateUserRole(userId, rol),
    onSuccess: () => {
      setRoleError(null);
      void queryClient.invalidateQueries({ queryKey: ['players'] });
    },
    onError: (error: unknown) => {
      setRoleError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo cambiar el rol del jugador.',
      );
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

  if (forbidden) {
    return (
      <p className={styles.message}>
        Tu ingreso al clan todavía no fue aprobado por un administrador.
      </p>
    );
  }

  const isAdmin = isAdminOrAbove(currentUserQuery.data?.rol);
  const isSuperAdmin = isSuperAdminRole(currentUserQuery.data?.rol);

  const columns: ColumnDef<PlayerRow, unknown>[] = [
    {
      id: 'imagen',
      header: 'Imagen',
      cell: ({ row }) =>
        row.original.imagenUrl ? (
          <img
            src={row.original.imagenUrl}
            alt={`Imagen de ${row.original.nombreBarco}`}
            className={styles.shipThumbnail}
          />
        ) : (
          <div className={styles.shipThumbnailPlaceholder} aria-hidden="true" />
        ),
    },
    {
      accessorKey: 'nombreBarco',
      header: 'Barco',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="text"
            defaultValue={row.original.nombreBarco}
            className={styles.editableInput}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value && value !== row.original.nombreBarco) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { nombre: value },
                });
              }
            }}
          />
        ) : (
          row.original.nombreBarco
        ),
    },
    {
      accessorKey: 'idCuenta',
      header: 'ID de cuenta',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="text"
            inputMode="numeric"
            defaultValue={row.original.idCuenta}
            className={styles.editableInput}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (
                value &&
                value !== row.original.idCuenta &&
                /^\d{1,15}$/.test(value)
              ) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { idCuenta: value },
                });
              }
            }}
          />
        ) : (
          row.original.idCuenta
        ),
    },
    {
      accessorKey: 'nivelMapa',
      header: 'Nivel de mapa',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="number"
            min={0}
            defaultValue={row.original.nivelMapa}
            className={styles.levelInput}
            onBlur={(event) => {
              const value = Number(event.target.value);
              if (value !== row.original.nivelMapa && !Number.isNaN(value)) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { nivelMapa: value },
                });
              }
            }}
          />
        ) : (
          row.original.nivelMapa
        ),
    },
    {
      accessorKey: 'fullCanones',
      header: 'Full cañones',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="checkbox"
            defaultChecked={row.original.fullCanones}
            onChange={(event) =>
              updateMutation.mutate({
                id: row.original.id,
                data: { fullCanones: event.target.checked },
              })
            }
          />
        ) : row.original.fullCanones ? (
          'Sí'
        ) : (
          'No'
        ),
    },
    {
      accessorKey: 'fullMastiles',
      header: 'Full mástiles',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="checkbox"
            defaultChecked={row.original.fullMastiles}
            onChange={(event) =>
              updateMutation.mutate({
                id: row.original.id,
                data: { fullMastiles: event.target.checked },
              })
            }
          />
        ) : row.original.fullMastiles ? (
          'Sí'
        ) : (
          'No'
        ),
    },
    {
      accessorKey: 'fullCubiertasOro',
      header: 'Full cubiertas oro',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="checkbox"
            defaultChecked={row.original.fullCubiertasOro}
            onChange={(event) =>
              updateMutation.mutate({
                id: row.original.id,
                data: { fullCubiertasOro: event.target.checked },
              })
            }
          />
        ) : row.original.fullCubiertasOro ? (
          'Sí'
        ) : (
          'No'
        ),
    },
    {
      accessorKey: 'fullCubiertasPerlas',
      header: 'Full cubiertas perlas',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="checkbox"
            defaultChecked={row.original.fullCubiertasPerlas}
            onChange={(event) =>
              updateMutation.mutate({
                id: row.original.id,
                data: { fullCubiertasPerlas: event.target.checked },
              })
            }
          />
        ) : row.original.fullCubiertasPerlas ? (
          'Sí'
        ) : (
          'No'
        ),
    },
    ...(isAdmin
      ? [
          {
            id: 'cuenta',
            header: 'Cuenta',
            cell: ({ row }: { row: { original: PlayerRow } }) =>
              row.original.estadoUsuario === 'DESACTIVADO' ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    toggleActiveMutation.mutate({
                      userId: row.original.userId,
                      activar: true,
                    })
                  }
                >
                  Reactivar
                </button>
              ) : (
                <ConfirmDialog
                  trigger={
                    <button type="button" className="btn-secondary">
                      Desactivar
                    </button>
                  }
                  title="Desactivar cuenta"
                  description={`¿Confirmás desactivar la cuenta asociada a "${row.original.nombreBarco}"? El jugador perderá acceso al resto de la plataforma hasta que se reactive.`}
                  confirmLabel="Desactivar"
                  variant="danger"
                  onConfirm={() =>
                    toggleActiveMutation.mutate({
                      userId: row.original.userId,
                      activar: false,
                    })
                  }
                />
              ),
          } as ColumnDef<PlayerRow, unknown>,
        ]
      : []),
    ...(isSuperAdmin
      ? [
          {
            id: 'rol',
            header: 'Rol',
            cell: ({ row }: { row: { original: PlayerRow } }) => (
              <RoleCell
                userId={row.original.userId}
                rolActual={row.original.rolUsuario}
                onConfirm={(userId, nuevoRol) =>
                  updateRoleMutation.mutate({ userId, rol: nuevoRol })
                }
              />
            ),
          } as ColumnDef<PlayerRow, unknown>,
        ]
      : []),
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Jugadores del clan</h1>
      </header>

      {roleError && <Alert variant="error">{roleError}</Alert>}

      {playersQuery.data && (
        <DataTable
          data={playersQuery.data}
          columns={columns}
          fileName="jugadores"
          emptyMessage="Todavía no hay jugadores aprobados con barcos declarados."
        />
      )}
    </div>
  );
}
