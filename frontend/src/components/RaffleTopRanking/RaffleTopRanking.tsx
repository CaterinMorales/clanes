import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchSorteoParticipantes } from '../../features/raffles/api';
import { getRelevantSorteo } from '../RaffleCountdown/RaffleCountdown.utils';
import { RaffleParticipantsTable } from '../RaffleParticipantsTable/RaffleParticipantsTable';
import type { Sorteo, SorteoParticipantesResponse } from '../../types/raffle';
import styles from './RaffleTopRanking.module.scss';

const TOP_N = 10;

function sliceTop(
  data: SorteoParticipantesResponse,
  limit: number,
): SorteoParticipantesResponse {
  if (data.tipo === 'TICKETS') {
    return { tipo: 'TICKETS', participantes: data.participantes.slice(0, limit) };
  }
  if (data.tipo === 'RANKING') {
    return { tipo: 'RANKING', participantes: data.participantes.slice(0, limit) };
  }
  return { tipo: 'AZAR', participantes: data.participantes.slice(0, limit) };
}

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
  if (data.tipo === 'AZAR' || data.participantes.length === 0) {
    return null;
  }

  const top10 = sliceTop(data, TOP_N);

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Top {TOP_N} — {sorteo.titulo}</h3>
      <RaffleParticipantsTable data={top10} />
    </div>
  );
}
