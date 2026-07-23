import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchPlayers, updateShip } from '../../features/players/api';
import { fetchCurrentUser } from '../../features/users/api';
import type { PlayerRow } from '../../types/player';
import { DataTable } from '../../components/DataTable/DataTable';
import { clearToken } from '../../lib/session';
import { ApiError } from '../../lib/api';
import { useNavigate, Link } from 'react-router-dom';
import styles from './PlayersPage.module.scss';

export function PlayersPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const currentUserQuery = useQuery({
    queryKey: ['me'],
    queryFn: fetchCurrentUser,
    retry: false,
  });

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

  const isAdmin = currentUserQuery.data?.rol === 'ADMIN';

  const columns: ColumnDef<PlayerRow, unknown>[] = [
    { accessorKey: 'jugador', header: 'Jugador' },
    { accessorKey: 'nombreBarco', header: 'Barco' },
    { accessorKey: 'idCuenta', header: 'ID de cuenta' },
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
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Jugadores del clan</h1>
        <div className={styles.headerActions}>
          {isAdmin && (
            <Link to="/admin/pendientes">Solicitudes pendientes</Link>
          )}
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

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
