import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import {
  fetchSorteo,
  fetchSorteoParticipantes,
} from '../../features/raffles/api';
import type {
  ParticipanteAzar,
  ParticipanteRanking,
  ParticipanteTickets,
} from '../../types/raffle';
import { DataTable } from '../../components/DataTable/DataTable';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { formatMonto } from '../../lib/formatMonto';
import styles from './RaffleDetailPage.module.scss';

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

const AZAR_COLUMNS: ColumnDef<ParticipanteAzar, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
];

const TICKETS_COLUMNS: ColumnDef<ParticipanteTickets, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
  { accessorKey: 'tickets', header: 'Tickets' },
  {
    id: 'progreso',
    header: 'Para el próximo ticket',
    cell: ({ row }) => {
      const { progresoProximoTicket } = row.original;
      if (progresoProximoTicket.length === 0) {
        return null;
      }
      return (
        <div className={styles.progresoList}>
          {progresoProximoTicket.map((progreso) => {
            const porcentaje = Math.min(
              100,
              Math.round((progreso.actual / progreso.total) * 100),
            );
            return (
              <div key={progreso.moneda} className={styles.progresoBar}>
                <div
                  className={styles.progresoFill}
                  style={{ width: `${porcentaje}%` }}
                />
                <span className={styles.progresoLabel}>
                  {formatMonto(progreso.actual)} / {formatMonto(progreso.total)}{' '}
                  {progreso.moneda}
                </span>
              </div>
            );
          })}
        </div>
      );
    },
  },
];

const RANKING_COLUMNS: ColumnDef<ParticipanteRanking, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
  { accessorKey: 'valor', header: 'Valor' },
];

export function RaffleDetailPage() {
  const { id } = useParams<{ id: string }>();

  const sorteoQuery = useQuery({
    queryKey: ['sorteo', id],
    queryFn: () => fetchSorteo(id ?? ''),
    enabled: !!id,
    retry: false,
  });

  const participantesQuery = useQuery({
    queryKey: ['sorteo-participantes', id],
    queryFn: () => fetchSorteoParticipantes(id ?? ''),
    enabled: !!id,
    retry: false,
  });

  const authError =
    sorteoQuery.error instanceof ApiError && sorteoQuery.error.status === 401;

  if (authError) {
    clearToken();
    return <p className={styles.message}>Tu sesión expiró, volvé a loguearte.</p>;
  }

  if (sorteoQuery.isError) {
    return (
      <p className={styles.message}>
        {sorteoQuery.error instanceof ApiError
          ? sorteoQuery.error.message
          : 'No se pudo cargar el sorteo.'}
      </p>
    );
  }

  if (!sorteoQuery.data) {
    return null;
  }

  const sorteo = sorteoQuery.data;
  const ganadorPorPremio = new Map(
    sorteo.ganadores.map((ganador) => [ganador.premioId, ganador]),
  );

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>{sorteo.titulo}</h1>
        <span className={styles.badge}>
          {ESTADO_LABELS[sorteo.estado] ?? sorteo.estado}
        </span>
      </header>

      {sorteo.imagenUrl && (
        <img className={styles.image} src={sorteo.imagenUrl} alt={sorteo.titulo} />
      )}

      <p className={styles.description}>{sorteo.descripcion}</p>

      <p className={styles.meta}>
        Tipo: {TIPO_LABELS[sorteo.tipo] ?? sorteo.tipo} · Fecha de inicio:{' '}
        {new Date(sorteo.fechaInicio).toLocaleString('es-AR')}
      </p>

      <section className={styles.section}>
        <h2>Premios</h2>
        <ul className={styles.premiosList}>
          {sorteo.premios.map((premio) => {
            const ganador = ganadorPorPremio.get(premio.id);
            return (
              <li key={premio.id} className={styles.premioItem}>
                <div>
                  <strong>{premio.nombre}</strong>
                  {premio.descripcion && <p>{premio.descripcion}</p>}
                </div>
                <span className={styles.ganador}>
                  {ganador
                    ? `Ganador: ${ganador.ship.nombre} (${ganador.ship.idCuenta})`
                    : 'Todavía sin definir'}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Participantes</h2>
        {participantesQuery.isError && (
          <p className={styles.message}>
            No se pudo cargar el listado de participantes.
          </p>
        )}
        {participantesQuery.data &&
          (participantesQuery.data.participantes.length === 0 ? (
            <p className={styles.message}>
              Todavía no hay participantes habilitados.
            </p>
          ) : participantesQuery.data.tipo === 'TICKETS' ? (
            <DataTable
              data={participantesQuery.data.participantes}
              columns={TICKETS_COLUMNS}
              fileName="participantes"
              emptyMessage="Todavía no hay participantes habilitados."
            />
          ) : participantesQuery.data.tipo === 'RANKING' ? (
            <DataTable
              data={participantesQuery.data.participantes}
              columns={RANKING_COLUMNS}
              fileName="participantes"
              emptyMessage="Todavía no hay participantes habilitados."
            />
          ) : (
            <DataTable
              data={participantesQuery.data.participantes}
              columns={AZAR_COLUMNS}
              fileName="participantes"
              emptyMessage="Todavía no hay participantes habilitados."
            />
          ))}
      </section>
    </div>
  );
}
