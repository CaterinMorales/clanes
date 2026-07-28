import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatRemaining } from '../EventCountdown/EventCountdown.utils';
import { getRelevantSorteo } from './RaffleCountdown.utils';
import type { Sorteo } from '../../types/raffle';
import styles from './RaffleCountdown.module.scss';

export function RaffleCountdown({ sorteos }: { sorteos: Sorteo[] }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const sorteo = getRelevantSorteo(sorteos, now);

  if (!sorteo) {
    return null;
  }

  const restante = new Date(sorteo.fechaInicio).getTime() - now;
  const yaComenzo = restante <= 0;

  return (
    <Link to={`/sorteos/${sorteo.id}`} className={styles.card}>
      {sorteo.imagenUrl && (
        <img src={sorteo.imagenUrl} alt={sorteo.titulo} className={styles.image} />
      )}
      <div className={styles.info}>
        <p className={styles.title}>{sorteo.titulo}</p>
        <p className={styles.description}>{sorteo.descripcion}</p>
        <p className={styles.time}>
          {yaComenzo ? 'Ya se puede sortear' : `Comienza en ${formatRemaining(restante)}`}
        </p>
      </div>
    </Link>
  );
}
