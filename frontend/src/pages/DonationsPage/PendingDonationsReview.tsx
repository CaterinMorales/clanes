import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveDonation,
  fetchPendingDonations,
  rejectDonation,
} from '../../features/donations/api';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { formatMonto } from '../../lib/formatMonto';
import styles from './DonationsPage.module.scss';

export function PendingDonationsReview() {
  const queryClient = useQueryClient();
  const [motivos, setMotivos] = useState<Record<string, string>>({});

  const pendingQuery = useQuery({
    queryKey: ['donations-pending'],
    queryFn: fetchPendingDonations,
    retry: false,
  });

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['donations-pending'] });
    void queryClient.invalidateQueries({ queryKey: ['donations'] });
  }

  const approveMutation = useMutation({
    mutationFn: approveDonation,
    onSuccess: invalidate,
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) =>
      rejectDonation(id, motivo),
    onSuccess: invalidate,
  });

  const pending = pendingQuery.data ?? [];

  return (
    <div className={styles.listSection}>
      <h2>Solicitudes de jugadores pendientes de revisión</h2>

      {pending.length === 0 && (
        <p className={styles.message}>No hay solicitudes pendientes.</p>
      )}

      <div className={styles.reviewGrid}>
        {pending.map((donation) => {
          const motivo = motivos[donation.id] ?? '';
          return (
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
                    alt={`Evidencia de la donación de ${donation.barco}`}
                    className={styles.reviewImage}
                  />
                </a>
              )}
              <div className={styles.reviewInfo}>
                <p className={styles.reviewPlayer}>{donation.barco}</p>
                <p>
                  {formatMonto(donation.monto)} {donation.moneda}
                </p>
                <p className={styles.reviewMotivo}>{donation.motivo}</p>
                <p className={styles.reviewFecha}>
                  {new Date(donation.fecha).toLocaleDateString('es-AR')}
                </p>

                <div className={styles.reviewActions}>
                  <ConfirmDialog
                    trigger={
                      <button type="button" className="btn-primary">
                        Aprobar
                      </button>
                    }
                    title="Aprobar donación"
                    description={`¿Confirmás aprobar la donación de ${donation.barco}?`}
                    confirmLabel="Aprobar"
                    onConfirm={() => approveMutation.mutate(donation.id)}
                  />

                  <input
                    type="text"
                    placeholder="Motivo del rechazo…"
                    value={motivo}
                    className={styles.reviewMotivoInput}
                    onChange={(event) =>
                      setMotivos((prev) => ({
                        ...prev,
                        [donation.id]: event.target.value,
                      }))
                    }
                  />
                  <ConfirmDialog
                    trigger={
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={!motivo.trim()}
                      >
                        Rechazar
                      </button>
                    }
                    title="Rechazar donación"
                    description={`¿Confirmás rechazar la donación de ${donation.barco}? Motivo: "${motivo}"`}
                    confirmLabel="Rechazar"
                    variant="danger"
                    onConfirm={() =>
                      rejectMutation.mutate({ id: donation.id, motivo })
                    }
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
