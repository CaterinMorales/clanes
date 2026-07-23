import { useQuery } from '@tanstack/react-query';
import { fetchPendingDonations } from '../../features/donations/api';
import styles from './DonationsPage.module.scss';

export function PendingDonationsReview() {
  const pendingQuery = useQuery({
    queryKey: ['donations-pending'],
    queryFn: fetchPendingDonations,
    retry: false,
  });

  const pending = pendingQuery.data ?? [];

  return (
    <div className={styles.listSection}>
      <h2>Solicitudes pendientes de revisión</h2>

      {pending.length === 0 && (
        <p className={styles.message}>No hay solicitudes pendientes.</p>
      )}

      <div className={styles.reviewGrid}>
        {pending.map((donation) => (
          <div key={donation.id} className={styles.reviewCard}>
            {donation.evidenciaUrl && (
              <a
                href={donation.evidenciaUrl}
                target="_blank"
                rel="noreferrer"
                className={styles.reviewImageLink}
              >
                <img
                  src={donation.evidenciaUrl}
                  alt={`Evidencia de la donación de ${donation.jugador}`}
                  className={styles.reviewImage}
                />
              </a>
            )}
            <div className={styles.reviewInfo}>
              <p className={styles.reviewPlayer}>{donation.jugador}</p>
              <p>
                {donation.monto} {donation.moneda}
              </p>
              <p className={styles.reviewMotivo}>{donation.motivo}</p>
              <p className={styles.reviewFecha}>
                {new Date(donation.fecha).toLocaleDateString('es-AR')}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
