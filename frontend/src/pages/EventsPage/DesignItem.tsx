import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchDesignPending,
  markDesignWinners,
} from '../../features/events/api';
import type { Design } from '../../features/events/api';
import { fetchPlayers } from '../../features/players/api';
import { ApiError } from '../../lib/api';
import styles from './EventsPage.module.scss';

interface DesignItemProps {
  design: Design;
  isAdmin: boolean;
}

export function DesignItem({ design, isAdmin }: DesignItemProps) {
  const queryClient = useQueryClient();
  const [showPending, setShowPending] = useState(false);
  const [showWinnersForm, setShowWinnersForm] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const playersQuery = useQuery({
    queryKey: ['players'],
    queryFn: fetchPlayers,
    enabled: showWinnersForm,
    retry: false,
  });

  const pendingQuery = useQuery({
    queryKey: ['design-pending', design.id],
    queryFn: () => fetchDesignPending(design.id),
    enabled: showPending,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: () => markDesignWinners(design.id, selectedUserIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-pending', design.id],
      });
      setSelectedUserIds([]);
      setShowWinnersForm(false);
    },
  });

  const jugadoresUnicos = Array.from(
    new Map(
      (playersQuery.data ?? []).map((player) => [
        player.userId,
        player.nombreBarco,
      ]),
    ),
  );

  return (
    <li className={styles.designItem}>
      <div className={styles.designHeader}>
        <div className={styles.designTitle}>
          {design.imagenUrl && (
            <a
              href={design.imagenUrl}
              target="_blank"
              rel="noreferrer"
              className={styles.designImageLink}
            >
              <img
                src={design.imagenUrl}
                alt={`Imagen del diseño ${design.nombre}`}
                className={styles.designImage}
              />
            </a>
          )}
          <span>{design.nombre}</span>
        </div>
        <div className={styles.designActions}>
          <button
            type="button"
            onClick={() => setShowPending((prev) => !prev)}
          >
            {showPending ? 'Ocultar pendientes' : 'Ver pendientes'}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowWinnersForm((prev) => !prev)}
            >
              {showWinnersForm ? 'Cancelar' : 'Marcar ganadores'}
            </button>
          )}
        </div>
      </div>

      {showPending && (
        <div className={styles.pendingList}>
          {pendingQuery.isLoading && <p className={styles.message}>Cargando…</p>}
          {pendingQuery.data && pendingQuery.data.length === 0 && (
            <p className={styles.message}>
              No quedan jugadores pendientes de ganar este diseño.
            </p>
          )}
          {pendingQuery.data && pendingQuery.data.length > 0 && (
            <ol>
              {pendingQuery.data.map((jugador) => (
                <li key={jugador.userId}>
                  {jugador.nombreBarco} — nivel {jugador.nivelMapa}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {isAdmin && showWinnersForm && (
        <div className={styles.winnersForm}>
          <div className={styles.playersList}>
            {jugadoresUnicos.map(([userId, nombreBarco]) => (
              <label key={userId} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={selectedUserIds.includes(userId)}
                  onChange={(event) => {
                    setSelectedUserIds((prev) =>
                      event.target.checked
                        ? [...prev, userId]
                        : prev.filter((id) => id !== userId),
                    );
                  }}
                />
                {nombreBarco}
              </label>
            ))}
          </div>
          <button
            type="button"
            disabled={mutation.isPending || selectedUserIds.length === 0}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Marcando…' : 'Confirmar ganadores'}
          </button>
          {mutation.isError && (
            <span className={styles.error}>
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo marcar a los ganadores.'}
            </span>
          )}
        </div>
      )}
    </li>
  );
}
