import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import {
  actualizarVisibilidadSorteo,
  createSorteo,
  fetchSorteos,
  publicarSorteo,
  updateSorteo,
} from '../../features/raffles/api';
import type { CreateSorteoInput } from '../../features/raffles/api';
import { fetchPlayers } from '../../features/players/api';
import type { RankingCriterio, Sorteo } from '../../types/raffle';
import { DataTable } from '../../components/DataTable/DataTable';
import { PlayerRafflesList } from './PlayerRafflesList';
import { Alert } from '../../components/Alert/Alert';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import styles from './RafflesPage.module.scss';

const TIPO_LABELS: Record<string, string> = {
  AZAR: 'Al azar',
  TICKETS: 'Por tickets',
  RANKING: 'Por ranking',
};

const ESTADO_LABELS: Record<string, string> = {
  BORRADOR: 'Borrador',
  PUBLICADO: 'Publicado',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
};

const premioSchema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá el nombre del premio.'),
  descripcion: z.string().trim().optional(),
  imagenUrl: z.string().trim().optional(),
  cantidadAlAgua: z
    .number()
    .int('La cantidad a tirar al agua debe ser un número entero.')
    .min(0, 'La cantidad a tirar al agua no puede ser negativa.')
    .max(5, 'La cantidad a tirar al agua no puede ser mayor a 5.'),
});

const reglaTicketSchema = z.object({
  criterio: z.enum(['DONACION_ORO', 'DONACION_PERLAS', 'ASISTENCIA_GUERRA']),
  montoPorTicket: z.number().positive('El monto por ticket debe ser mayor a 0.'),
  fechaDesde: z.string().min(1, 'Ingresá la fecha desde.'),
  fechaHasta: z.string().min(1, 'Ingresá la fecha hasta.'),
});

const formSchema = z
  .object({
    titulo: z.string().trim().min(1, 'Ingresá el título.'),
    descripcion: z.string().trim().min(1, 'Ingresá la descripción (reglas).'),
    imagenUrl: z.string().trim().optional(),
    tipo: z.enum(['AZAR', 'TICKETS', 'RANKING']),
    fechaInicio: z.string().min(1, 'Ingresá la fecha de inicio.'),
    incluirTodosLosBarcos: z.boolean(),
    participantesShipIds: z.array(z.string()),
    premios: z.array(premioSchema).min(1, 'Agregá al menos un premio.'),
    reglasTicket: z.array(reglaTicketSchema),
    criterioRankingCriterio: z.string().optional(),
    criterioRankingFechaDesde: z.string().optional(),
    criterioRankingFechaHasta: z.string().optional(),
  })
  .refine(
    (data) =>
      data.tipo !== 'AZAR' ||
      data.incluirTodosLosBarcos ||
      data.participantesShipIds.length > 0,
    {
      message: 'Incluí a todos los barcos o elegí al menos un participante.',
      path: ['participantesShipIds'],
    },
  )
  .refine((data) => data.tipo !== 'TICKETS' || data.reglasTicket.length > 0, {
    message: 'Agregá al menos una regla de ticket.',
    path: ['reglasTicket'],
  })
  .refine((data) => data.tipo !== 'RANKING' || !!data.criterioRankingCriterio, {
    message: 'Elegí un criterio de ranking.',
    path: ['criterioRankingCriterio'],
  })
  .refine(
    (data) =>
      data.tipo !== 'RANKING' ||
      (!!data.criterioRankingFechaDesde && !!data.criterioRankingFechaHasta),
    {
      message: 'Completá el rango de fechas del ranking.',
      path: ['criterioRankingFechaHasta'],
    },
  );

type FormValues = z.infer<typeof formSchema>;

const DEFAULT_VALUES: FormValues = {
  titulo: '',
  descripcion: '',
  imagenUrl: '',
  tipo: 'AZAR',
  fechaInicio: '',
  incluirTodosLosBarcos: true,
  participantesShipIds: [],
  premios: [{ nombre: '', descripcion: '', imagenUrl: '', cantidadAlAgua: 0 }],
  reglasTicket: [],
  criterioRankingCriterio: '',
  criterioRankingFechaDesde: '',
  criterioRankingFechaHasta: '',
};

function arrayError(err: unknown): string | undefined {
  if (!err) {
    return undefined;
  }
  const candidate = err as { message?: unknown; root?: { message?: unknown } };
  if (typeof candidate.root?.message === 'string') {
    return candidate.root.message;
  }
  if (typeof candidate.message === 'string') {
    return candidate.message;
  }
  return undefined;
}

function toDateInputValue(iso: string) {
  return iso.slice(0, 10);
}

function toDateTimeLocalValue(iso: string) {
  return iso.slice(0, 16);
}

function sorteoToFormValues(sorteo: Sorteo): FormValues {
  const criterio = sorteo.criteriosRanking[0];
  return {
    titulo: sorteo.titulo,
    descripcion: sorteo.descripcion,
    imagenUrl: sorteo.imagenUrl ?? '',
    tipo: sorteo.tipo,
    fechaInicio: toDateTimeLocalValue(sorteo.fechaInicio),
    incluirTodosLosBarcos: sorteo.incluirTodosLosBarcos,
    participantesShipIds: sorteo.participantes.map((p) => p.shipId),
    premios: sorteo.premios.length
      ? sorteo.premios
          .slice()
          .sort((a, b) => a.orden - b.orden)
          .map((p) => ({
            nombre: p.nombre,
            descripcion: p.descripcion ?? '',
            imagenUrl: p.imagenUrl ?? '',
            cantidadAlAgua: p.cantidadAlAgua,
          }))
      : [{ nombre: '', descripcion: '', imagenUrl: '', cantidadAlAgua: 0 }],
    reglasTicket: sorteo.reglasTicket.map((r) => ({
      criterio: r.criterio,
      montoPorTicket: Number(r.montoPorTicket),
      fechaDesde: toDateInputValue(r.fechaDesde),
      fechaHasta: toDateInputValue(r.fechaHasta),
    })),
    criterioRankingCriterio: criterio?.criterio ?? '',
    criterioRankingFechaDesde: criterio ? toDateInputValue(criterio.fechaDesde) : '',
    criterioRankingFechaHasta: criterio ? toDateInputValue(criterio.fechaHasta) : '',
  };
}

function buildPayload(values: FormValues): CreateSorteoInput {
  return {
    titulo: values.titulo,
    descripcion: values.descripcion,
    imagenUrl: values.imagenUrl || undefined,
    tipo: values.tipo,
    fechaInicio: new Date(values.fechaInicio).toISOString(),
    incluirTodosLosBarcos:
      values.tipo === 'AZAR' ? values.incluirTodosLosBarcos : undefined,
    participantesShipIds:
      values.tipo === 'AZAR' && !values.incluirTodosLosBarcos
        ? values.participantesShipIds
        : undefined,
    premios: values.premios.map((premio, index) => ({
      nombre: premio.nombre,
      descripcion: premio.descripcion || undefined,
      imagenUrl: premio.imagenUrl || undefined,
      orden: index,
      cantidadAlAgua: premio.cantidadAlAgua,
    })),
    reglasTicket:
      values.tipo === 'TICKETS'
        ? values.reglasTicket.map((regla) => ({
            criterio: regla.criterio,
            montoPorTicket: regla.montoPorTicket,
            fechaDesde: new Date(`${regla.fechaDesde}T00:00:00`).toISOString(),
            fechaHasta: new Date(`${regla.fechaHasta}T23:59:59`).toISOString(),
          }))
        : undefined,
    criterioRanking:
      values.tipo === 'RANKING' && values.criterioRankingCriterio
        ? {
            criterio: values.criterioRankingCriterio as RankingCriterio,
            fechaDesde: new Date(
              `${values.criterioRankingFechaDesde}T00:00:00`,
            ).toISOString(),
            fechaHasta: new Date(
              `${values.criterioRankingFechaHasta}T23:59:59`,
            ).toISOString(),
          }
        : undefined,
  };
}

export function RafflesPage() {
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);

  const isAdmin = isAdminOrAbove(currentUserQuery.data?.rol);

  const sorteosQuery = useQuery({
    queryKey: ['sorteos'],
    queryFn: fetchSorteos,
    enabled: isAdmin,
    retry: false,
  });

  const playersQuery = useQuery({
    queryKey: ['players'],
    queryFn: fetchPlayers,
    enabled: isAdmin,
    retry: false,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const premiosArray = useFieldArray({ control, name: 'premios' });
  const reglasTicketArray = useFieldArray({ control, name: 'reglasTicket' });

  const tipo = watch('tipo');
  const incluirTodosLosBarcos = watch('incluirTodosLosBarcos');

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) =>
      editingId
        ? updateSorteo(editingId, buildPayload(values))
        : createSorteo(buildPayload(values)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sorteos'] });
      setEditingId(null);
      reset(DEFAULT_VALUES);
    },
  });

  const publicarMutation = useMutation({
    mutationFn: (id: string) => publicarSorteo(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sorteos'] });
    },
  });

  const visibilidadMutation = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) =>
      actualizarVisibilidadSorteo(id, visible),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sorteos'] });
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

  if (currentUserQuery.isPending) {
    return null;
  }

  if (!isAdmin) {
    return <PlayerRafflesList />;
  }

  const barcos = playersQuery.data ?? [];

  function startEdit(sorteo: Sorteo) {
    setEditingId(sorteo.id);
    reset(sorteoToFormValues(sorteo));
  }

  function cancelEdit() {
    setEditingId(null);
    reset(DEFAULT_VALUES);
  }

  const columns: ColumnDef<Sorteo, unknown>[] = [
    { accessorKey: 'titulo', header: 'Título' },
    {
      accessorKey: 'tipo',
      header: 'Tipo',
      cell: ({ getValue }) => TIPO_LABELS[getValue<string>()] ?? getValue<string>(),
    },
    {
      accessorKey: 'estado',
      header: 'Estado',
      cell: ({ getValue }) => ESTADO_LABELS[getValue<string>()] ?? getValue<string>(),
    },
    {
      accessorKey: 'fechaInicio',
      header: 'Fecha de inicio',
      cell: ({ getValue }) => new Date(getValue<string>()).toLocaleString('es-AR'),
    },
    {
      id: 'visibleParaJugadores',
      header: 'Visible para jugadores',
      cell: ({ row }) => {
        const sorteo = row.original;
        if (sorteo.estado === 'BORRADOR') {
          return null;
        }
        return (
          <input
            type="checkbox"
            checked={sorteo.visibleParaJugadores}
            aria-label={`Visible para jugadores: ${sorteo.titulo}`}
            disabled={visibilidadMutation.isPending}
            onChange={(event) =>
              visibilidadMutation.mutate({
                id: sorteo.id,
                visible: event.target.checked,
              })
            }
          />
        );
      },
    },
    {
      id: 'acciones',
      header: 'Acciones',
      cell: ({ row }) => {
        const sorteo = row.original;
        return (
          <div className={styles.rowActions}>
            <Link to={`/sorteos/${sorteo.id}`} className="btn-secondary">
              Ver participantes
            </Link>
            {sorteo.estado === 'BORRADOR' && (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => startEdit(sorteo)}
                >
                  Editar
                </button>
                <ConfirmDialog
                  trigger={
                    <button type="button" className="btn-primary">
                      Publicar
                    </button>
                  }
                  title="Publicar sorteo"
                  description={`¿Confirmás publicar "${sorteo.titulo}"? Se notificará a los jugadores habilitados y se generará un anuncio.`}
                  confirmLabel="Publicar"
                  onConfirm={() => publicarMutation.mutate(sorteo.id)}
                />
              </>
            )}
            {(sorteo.estado === 'PUBLICADO' || sorteo.estado === 'EN_CURSO') && (
              <Link to={`/sorteos/${sorteo.id}/sortear`} className="btn-primary">
                Sortear premios
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Sorteos</h1>
      </header>

      <form
        className={styles.form}
        onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
      >
        <h2>{editingId ? 'Editar sorteo' : 'Nuevo sorteo'}</h2>

        <div className={styles.field}>
          <label htmlFor="titulo">Título</label>
          <input id="titulo" {...register('titulo')} />
          {errors.titulo && (
            <span className={styles.error}>{errors.titulo.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="descripcion">Descripción / reglas</label>
          <textarea id="descripcion" rows={3} {...register('descripcion')} />
          {errors.descripcion && (
            <span className={styles.error}>{errors.descripcion.message}</span>
          )}
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="imagenUrl">URL de imagen (opcional)</label>
            <input id="imagenUrl" {...register('imagenUrl')} />
          </div>

          <div className={styles.field}>
            <label htmlFor="tipo">Tipo de sorteo</label>
            <select id="tipo" {...register('tipo')} disabled={!!editingId}>
              <option value="AZAR">Al azar</option>
              <option value="TICKETS">Por tickets</option>
              <option value="RANKING">Por ranking</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="fechaInicio">Fecha de inicio</label>
            <input id="fechaInicio" type="datetime-local" {...register('fechaInicio')} />
            {errors.fechaInicio && (
              <span className={styles.error}>{errors.fechaInicio.message}</span>
            )}
          </div>
        </div>

        {tipo === 'AZAR' && (
          <div className={styles.section}>
            <label className={styles.checkboxLabel}>
              <input type="checkbox" {...register('incluirTodosLosBarcos')} />
              Incluir a todos los barcos del clan
            </label>

            {!incluirTodosLosBarcos && (
              <Controller
                control={control}
                name="participantesShipIds"
                render={({ field }) => (
                  <div className={styles.playersList}>
                    {barcos.map((barco) => (
                      <label key={barco.id} className={styles.checkboxLabel}>
                        <input
                          type="checkbox"
                          checked={field.value.includes(barco.id)}
                          onChange={(event) => {
                            field.onChange(
                              event.target.checked
                                ? [...field.value, barco.id]
                                : field.value.filter((id) => id !== barco.id),
                            );
                          }}
                        />
                        {barco.nombreBarco} ({barco.idCuenta})
                      </label>
                    ))}
                  </div>
                )}
              />
            )}
            {arrayError(errors.participantesShipIds) && (
              <span className={styles.error}>
                {arrayError(errors.participantesShipIds)}
              </span>
            )}
          </div>
        )}

        {tipo === 'TICKETS' && (
          <div className={styles.section}>
            <h3>Reglas de ticket</h3>
            {reglasTicketArray.fields.map((field, index) => (
              <div className={styles.row} key={field.id}>
                <div className={styles.field}>
                  <label htmlFor={`ticket-criterio-${index}`}>Criterio</label>
                  <select
                    id={`ticket-criterio-${index}`}
                    {...register(`reglasTicket.${index}.criterio`)}
                  >
                    <option value="DONACION_ORO">Donación de oro</option>
                    <option value="DONACION_PERLAS">Donación de perlas</option>
                    <option value="ASISTENCIA_GUERRA" disabled>
                      Asistencia a guerras (Próximamente)
                    </option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor={`ticket-monto-${index}`}>Monto por ticket</label>
                  <input
                    id={`ticket-monto-${index}`}
                    type="number"
                    step="0.01"
                    {...register(`reglasTicket.${index}.montoPorTicket`, {
                      valueAsNumber: true,
                    })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor={`ticket-desde-${index}`}>Desde</label>
                  <input
                    id={`ticket-desde-${index}`}
                    type="date"
                    {...register(`reglasTicket.${index}.fechaDesde`)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor={`ticket-hasta-${index}`}>Hasta</label>
                  <input
                    id={`ticket-hasta-${index}`}
                    type="date"
                    {...register(`reglasTicket.${index}.fechaHasta`)}
                  />
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => reglasTicketArray.remove(index)}
                >
                  Quitar
                </button>
              </div>
            ))}
            {arrayError(errors.reglasTicket) && (
              <span className={styles.error}>{arrayError(errors.reglasTicket)}</span>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                reglasTicketArray.append({
                  criterio: 'DONACION_ORO',
                  montoPorTicket: 0,
                  fechaDesde: '',
                  fechaHasta: '',
                })
              }
            >
              Agregar regla de ticket
            </button>
          </div>
        )}

        {tipo === 'RANKING' && (
          <div className={styles.section}>
            <h3>Criterio de ranking</h3>
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="ranking-criterio">Criterio</label>
                <select id="ranking-criterio" {...register('criterioRankingCriterio')}>
                  <option value="">Elegí un criterio…</option>
                  <option value="CANTIDAD_DONACIONES_ORO">
                    Cantidad de donaciones de oro
                  </option>
                  <option value="CANTIDAD_DONACIONES_PERLAS">
                    Cantidad de donaciones de perlas
                  </option>
                  <option value="CANTIDAD_GUERRAS" disabled>
                    Cantidad de guerras (Próximamente)
                  </option>
                </select>
                {errors.criterioRankingCriterio && (
                  <span className={styles.error}>
                    {errors.criterioRankingCriterio.message}
                  </span>
                )}
              </div>
              <div className={styles.field}>
                <label htmlFor="ranking-desde">Desde</label>
                <input
                  id="ranking-desde"
                  type="date"
                  {...register('criterioRankingFechaDesde')}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="ranking-hasta">Hasta</label>
                <input
                  id="ranking-hasta"
                  type="date"
                  {...register('criterioRankingFechaHasta')}
                />
                {errors.criterioRankingFechaHasta && (
                  <span className={styles.error}>
                    {errors.criterioRankingFechaHasta.message}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <div className={styles.section}>
          <h3>Premios</h3>
          {premiosArray.fields.map((field, index) => (
            <div className={styles.row} key={field.id}>
              <div className={styles.field}>
                <label htmlFor={`premio-nombre-${index}`}>Nombre</label>
                <input
                  id={`premio-nombre-${index}`}
                  {...register(`premios.${index}.nombre`)}
                />
                {errors.premios?.[index]?.nombre && (
                  <span className={styles.error}>
                    {errors.premios[index]?.nombre?.message}
                  </span>
                )}
              </div>
              <div className={styles.field}>
                <label htmlFor={`premio-descripcion-${index}`}>
                  Descripción (opcional)
                </label>
                <input
                  id={`premio-descripcion-${index}`}
                  {...register(`premios.${index}.descripcion`)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor={`premio-imagen-${index}`}>
                  URL de imagen (opcional)
                </label>
                <input
                  id={`premio-imagen-${index}`}
                  {...register(`premios.${index}.imagenUrl`)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor={`premio-cantidad-al-agua-${index}`}>
                  Cantidad a tirar al agua
                </label>
                <input
                  id={`premio-cantidad-al-agua-${index}`}
                  type="number"
                  min={0}
                  max={5}
                  {...register(`premios.${index}.cantidadAlAgua`, {
                    valueAsNumber: true,
                  })}
                />
                {errors.premios?.[index]?.cantidadAlAgua && (
                  <span className={styles.error}>
                    {errors.premios[index]?.cantidadAlAgua?.message}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => premiosArray.remove(index)}
                disabled={premiosArray.fields.length === 1}
              >
                Quitar
              </button>
            </div>
          ))}
          {arrayError(errors.premios) && (
            <span className={styles.error}>{arrayError(errors.premios)}</span>
          )}
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              premiosArray.append({
                nombre: '',
                descripcion: '',
                imagenUrl: '',
                cantidadAlAgua: 0,
              })
            }
          >
            Agregar premio
          </button>
        </div>

        <div className={styles.formActions}>
          <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>
            {saveMutation.isPending
              ? 'Guardando…'
              : editingId
                ? 'Guardar cambios'
                : 'Crear sorteo'}
          </button>
          {editingId && (
            <button type="button" className="btn-secondary" onClick={cancelEdit}>
              Cancelar edición
            </button>
          )}
        </div>

        {saveMutation.isSuccess && (
          <Alert variant="success">
            {editingId ? 'Sorteo actualizado.' : 'Sorteo creado en borrador.'}
          </Alert>
        )}
        {saveMutation.isError && (
          <Alert variant="error">
            {saveMutation.error instanceof ApiError
              ? saveMutation.error.message
              : 'No se pudo guardar el sorteo. Intentá de nuevo.'}
          </Alert>
        )}
      </form>

      {publicarMutation.isError && (
        <Alert variant="error">
          {publicarMutation.error instanceof ApiError
            ? publicarMutation.error.message
            : 'No se pudo publicar el sorteo.'}
        </Alert>
      )}

      {visibilidadMutation.isError && (
        <Alert variant="error">
          {visibilidadMutation.error instanceof ApiError
            ? visibilidadMutation.error.message
            : 'No se pudo cambiar la visibilidad del sorteo.'}
        </Alert>
      )}

      {sorteosQuery.data && (
        <DataTable
          data={sorteosQuery.data}
          columns={columns}
          fileName="sorteos"
          emptyMessage="Todavía no hay sorteos creados."
        />
      )}
    </div>
  );
}
