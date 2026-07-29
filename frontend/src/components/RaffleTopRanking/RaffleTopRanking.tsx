import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchSorteoParticipantes } from '../../features/raffles/api';
import { getRelevantSorteo } from '../RaffleCountdown/RaffleCountdown.utils';
import type { Sorteo } from '../../types/raffle';
import styles from './RaffleTopRanking.module.scss';

const TOP_N = 10;

export function RaffleTopRanking({ sorteos }: { sorteos: Sorteo[] }) {
  const [now] = useState(() => Date.now());
  const sorteo = getRelevantSorteo(sorteos, now);
  const habilitado = !!sorteo && (sorteo.tipo === 'TICKETS' || sorteo.tipo === 'RANKING');

  const participantesQuery = useQuery({
    queryKey: ['sorteo-participantes', sorteo?.id],
    queryFn: () => fetchSorteoParticipantes(sorteo?.id ?? ''),
    enabled: habilitado,
    retry: false,
  });

  if (!habilitado || !sorteo || !participantesQuery.data) {
    return null;
  }

  const { data } = participantesQuery;
  if (data.tipo === 'AZAR') {
    return null;
  }

  const top10 = data.participantes.slice(0, TOP_N);

  if (top10.length === 0) {
    return null;
  }

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Top {TOP_N} — {sorteo.titulo}</h3>
      <ol className={styles.list}>
        {top10.map((participante) => (
          <li key={participante.shipId} className={styles.item}>
            <span className={styles.barco}>{participante.nombreBarco}</span>
            <span className={styles.valor}>
              {'tickets' in participante
                ? `${participante.tickets} ticket(s)`
                : participante.valor}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
