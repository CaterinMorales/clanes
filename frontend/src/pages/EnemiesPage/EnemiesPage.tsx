import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createEnemy,
  deleteEnemy,
  fetchEnemies,
  updateEnemy,
} from '../../features/enemies/api';
import type { Enemy } from '../../features/enemies/api';
import { DataTable } from '../../components/DataTable/DataTable';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { Alert } from '../../components/Alert/Alert';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import styles from './EnemiesPage.module.scss';

export function EnemiesPage() {
  const queryClient = useQueryClient();
  const currentUserQuery = useCurrentUser();

  const [nombre, setNombre] = useState('');
  const [idJugador, setIdJugador] = useState('');
  const [clan, setClan] = useState('');
  const [notas, setNotas] = useState('');

  const enemiesQuery = useQuery({
    queryKey: ['enemies'],
    queryFn: fetchEnemies,
    retry: false,
  });

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['enemies'] });
  }

  const createMutation = useMutation({
    mutationFn: createEnemy,
    onSuccess: () => {
      invalidate();
      setNombre('');
      setIdJugador('');
      setClan('');
      setNotas('');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof updateEnemy>[1];
    }) => updateEnemy(id, data),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteEnemy,
    onSuccess: invalidate,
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

  const columns: ColumnDef<Enemy, unknown>[] = [
    {
      accessorKey: 'nombre',
      header: 'Nombre',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="text"
            defaultValue={row.original.nombre}
            className={styles.editableInput}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value && value !== row.original.nombre) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { nombre: value },
                });
              }
            }}
          />
        ) : (
          row.original.nombre
        ),
    },
    {
      accessorKey: 'idJugador',
      header: 'ID de jugador',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="text"
            defaultValue={row.original.idJugador}
            className={styles.editableInput}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value && value !== row.original.idJugador) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { idJugador: value },
                });
              }
            }}
          />
        ) : (
          row.original.idJugador
        ),
    },
    {
      accessorKey: 'clan',
      header: 'Clan',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="text"
            defaultValue={row.original.clan}
            className={styles.editableInput}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value && value !== row.original.clan) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { clan: value },
                });
              }
            }}
          />
        ) : (
          row.original.clan
        ),
    },
    {
      accessorKey: 'notas',
      header: 'Notas',
      cell: ({ row }) =>
        isAdmin ? (
          <input
            type="text"
            defaultValue={row.original.notas ?? ''}
            className={styles.editableInput}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value !== (row.original.notas ?? '')) {
                updateMutation.mutate({
                  id: row.original.id,
                  data: { notas: value },
                });
              }
            }}
          />
        ) : (
          row.original.notas ?? '—'
        ),
    },
    ...(isAdmin
      ? [
          {
            id: 'acciones',
            header: 'Acciones',
            cell: ({ row }: { row: { original: Enemy } }) => (
              <ConfirmDialog
                trigger={
                  <button type="button" className="btn-danger">
                    Eliminar
                  </button>
                }
                title="Eliminar enemigo"
                description={`¿Confirmás eliminar a "${row.original.nombre}" del listado de enemigos?`}
                confirmLabel="Eliminar"
                variant="danger"
                onConfirm={() => deleteMutation.mutate(row.original.id)}
              />
            ),
          } as ColumnDef<Enemy, unknown>,
        ]
      : []),
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Enemigos</h1>
      </header>

      {isAdmin && (
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (nombre.trim() && idJugador.trim() && clan.trim()) {
              createMutation.mutate({
                nombre,
                idJugador,
                clan,
                notas: notas || undefined,
              });
            }
          }}
        >
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="nombre">Nombre</label>
              <input
                id="nombre"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="idJugador">ID de jugador</label>
              <input
                id="idJugador"
                value={idJugador}
                onChange={(event) => setIdJugador(event.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="clan">Clan</label>
              <input
                id="clan"
                value={clan}
                onChange={(event) => setClan(event.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="notas">Notas (opcional)</label>
            <input
              id="notas"
              value={notas}
              onChange={(event) => setNotas(event.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? 'Agregando…' : 'Agregar enemigo'}
          </button>

          {createMutation.isError && (
            <Alert variant="error">
              {createMutation.error instanceof ApiError
                ? createMutation.error.message
                : 'No se pudo agregar el enemigo. Intentá de nuevo.'}
            </Alert>
          )}
        </form>
      )}

      {enemiesQuery.data && (
        <DataTable
          data={enemiesQuery.data}
          columns={columns}
          fileName="enemigos"
          emptyMessage="Todavía no hay enemigos registrados."
        />
      )}
    </div>
  );
}
