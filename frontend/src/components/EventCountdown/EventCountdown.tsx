import { useEffect, useState } from 'react';
import type { EventRow } from '../../features/events/api';
import { formatRemaining, getRelevantEvent } from './EventCountdown.utils';
import styles from './EventCountdown.module.scss';

export function EventCountdown({ events }: { events: EventRow[] }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const relevante = getRelevantEvent(events, now);

  if (!relevante) {
    return (
      <p className={styles.message}>
        No hay eventos próximos programados.
      </p>
    );
  }

  const restante = new Date(relevante.objetivo).getTime() - now;

  return (
    <div className={styles.countdown}>
      <p className={styles.eventName}>{relevante.event.nombre}</p>
      <p className={styles.phase}>
        {relevante.fase === 'inicio' ? 'Comienza en' : 'Finaliza en'}
      </p>
      <p className={styles.time}>{formatRemaining(restante)}</p>
    </div>
  );
}
