import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  fetchSorteo,
  fetchSorteoParticipantes,
} from '../../features/raffles/api';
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
          ) : (
            <ol className={styles.participantesList}>
              {participantesQuery.data.participantes.map((participante) => (
                <li key={participante.shipId}>
                  {participante.nombreBarco} ({participante.idCuenta})
                  {'tickets' in participante &&
                    ` — ${participante.tickets} ticket(s)`}
                  {'valor' in participante && ` — ${participante.valor}`}
                  {'faltanParaProximoTicket' in participante &&
                    participante.faltanParaProximoTicket.length > 0 && (
                      <span className={styles.faltanTicket}>
                        {' '}
                        (te faltan{' '}
                        {participante.faltanParaProximoTicket
                          .map(
                            (falta) =>
                              `${formatMonto(falta.monto)} ${falta.moneda}`,
                          )
                          .join(' o ')}{' '}
                        para tu próximo ticket)
                      </span>
                    )}
                </li>
              ))}
            </ol>
          ))}
      </section>
    </div>
  );
}
