import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchDesignPending,
  fetchDesignQueue,
  fetchDesignWinners,
  markDesignWinners,
  removeFromDesignQueue,
  resolveDesignTurn,
  setDesignQueue,
} from '../../features/events/api';
import type { Design } from '../../features/events/api';
import { ApiError } from '../../lib/api';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import styles from './EventsPage.module.scss';

interface DesignItemProps {
  design: Design;
  isAdmin: boolean;
}

export function DesignItem({ design, isAdmin }: DesignItemProps) {
  const queryClient = useQueryClient();
  const [showPending, setShowPending] = useState(false);
  const [showWinnersList, setShowWinnersList] = useState(false);
  const [showWinnersForm, setShowWinnersForm] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [showQueue, setShowQueue] = useState(false);
  const [showQueueForm, setShowQueueForm] = useState(false);
  const [selectedQueueUserIds, setSelectedQueueUserIds] = useState<string[]>(
    [],
  );

  const pendingQuery = useQuery({
    queryKey: ['design-pending', design.id],
    queryFn: () => fetchDesignPending(design.id),
    enabled: showPending || showWinnersForm || showQueueForm,
    retry: false,
  });

  const winnersListQuery = useQuery({
    queryKey: ['design-winners', design.id],
    queryFn: () => fetchDesignWinners(design.id),
    enabled: showWinnersList,
    retry: false,
  });

  const queueQuery = useQuery({
    queryKey: ['design-queue', design.id],
    queryFn: () => fetchDesignQueue(design.id),
    enabled: showQueue,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: () => markDesignWinners(design.id, selectedUserIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-pending', design.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['design-winners', design.id],
      });
      setSelectedUserIds([]);
      setShowWinnersForm(false);
    },
  });

  const setQueueMutation = useMutation({
    mutationFn: () => setDesignQueue(design.id, selectedQueueUserIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
      setSelectedQueueUserIds([]);
      setShowQueueForm(false);
    },
  });

  const resolveTurnMutation = useMutation({
    mutationFn: (gano: boolean) => resolveDesignTurn(design.id, gano),
    onSuccess: (_data, gano) => {
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
      if (gano) {
        void queryClient.invalidateQueries({
          queryKey: ['design-winners', design.id],
        });
        void queryClient.invalidateQueries({
          queryKey: ['design-pending', design.id],
        });
      }
    },
  });

  const removeFromQueueMutation = useMutation({
    mutationFn: (userId: string) => removeFromDesignQueue(design.id, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
    },
  });

  const jugadoresPendientes = (pendingQuery.data ?? []).map(
    (jugador) => [jugador.userId, jugador.nombreBarco] as const,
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
          <button
            type="button"
            onClick={() => setShowWinnersList((prev) => !prev)}
          >
            {showWinnersList ? 'Ocultar ganadores' : 'Ver ganadores'}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowWinnersForm((prev) => !prev)}
            >
              {showWinnersForm ? 'Cancelar' : 'Marcar ganadores'}
            </button>
          )}
          <button type="button" onClick={() => setShowQueue((prev) => !prev)}>
            {showQueue ? 'Ocultar cola de turnos' : 'Ver cola de turnos'}
          </button>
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

      {showWinnersList && (
        <div className={styles.pendingList}>
          {winnersListQuery.isLoading && (
            <p className={styles.message}>Cargando…</p>
          )}
          {winnersListQuery.data && winnersListQuery.data.length === 0 && (
            <p className={styles.message}>
              Todavía nadie ganó este diseño.
            </p>
          )}
          {winnersListQuery.data && winnersListQuery.data.length > 0 && (
            <ol>
              {winnersListQuery.data.map((jugador) => (
                <li key={jugador.userId}>{jugador.nombreBarco}</li>
              ))}
            </ol>
          )}
        </div>
      )}

      {isAdmin && showWinnersForm && (
        <div className={styles.winnersForm}>
          <div className={styles.playersList}>
            {jugadoresPendientes.map(([userId, nombreBarco]) => (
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

      {showQueue && (
        <div className={styles.pendingList}>
          {queueQuery.isLoading && <p className={styles.message}>Cargando…</p>}
          {queueQuery.data && queueQuery.data.length === 0 && (
            <p className={styles.message}>No hay cola armada para este diseño.</p>
          )}
          {queueQuery.data && queueQuery.data.length > 0 && (
            <ol>
              {queueQuery.data.map((jugador, index) => (
                <li key={jugador.userId}>
                  {jugador.nombreBarco}
                  {index === 0 && (
                    <>
                      {' '}
                      <strong>— turno actual</strong>
                      {isAdmin && (
                        <span className={styles.designActions}>
                          <ConfirmDialog
                            trigger={
                              <button type="button" disabled={resolveTurnMutation.isPending}>
                                Ganó el diseño
                              </button>
                            }
                            title="Confirmar ganador"
                            description={`¿Confirmás que ${jugador.nombreBarco} ganó el diseño con su tiro?`}
                            confirmLabel="Ganó"
                            onConfirm={() => resolveTurnMutation.mutate(true)}
                          />
                          <button
                            type="button"
                            disabled={resolveTurnMutation.isPending}
                            onClick={() => resolveTurnMutation.mutate(false)}
                          >
                            No lo ganó, pasa al final
                          </button>
                        </span>
                      )}
                    </>
                  )}
                  {isAdmin && (
                    <ConfirmDialog
                      trigger={
                        <button
                          type="button"
                          disabled={removeFromQueueMutation.isPending}
                        >
                          Quitar de la cola
                        </button>
                      }
                      title="Quitar jugador de la cola"
                      description={`¿Seguro que querés sacar a ${jugador.nombreBarco} de la cola de turnos?`}
                      confirmLabel="Quitar"
                      variant="danger"
                      onConfirm={() =>
                        removeFromQueueMutation.mutate(jugador.userId)
                      }
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
          {resolveTurnMutation.isError && (
            <span className={styles.error}>
              {resolveTurnMutation.error instanceof ApiError
                ? resolveTurnMutation.error.message
                : 'No se pudo resolver el turno.'}
            </span>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowQueueForm((prev) => !prev)}
            >
              {showQueueForm ? 'Cancelar' : 'Armar cola'}
            </button>
          )}

          {isAdmin && showQueueForm && (
            <div className={styles.winnersForm}>
              <div className={styles.playersList}>
                {jugadoresPendientes.map(([userId, nombreBarco]) => (
                  <label key={userId} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={selectedQueueUserIds.includes(userId)}
                      onChange={(event) => {
                        setSelectedQueueUserIds((prev) =>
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
              <ConfirmDialog
                trigger={
                  <button
                    type="button"
                    disabled={
                      setQueueMutation.isPending ||
                      selectedQueueUserIds.length === 0
                    }
                  >
                    {setQueueMutation.isPending ? 'Armando…' : 'Confirmar cola'}
                  </button>
                }
                title="Armar cola de turnos"
                description={
                  queueQuery.data && queueQuery.data.length > 0
                    ? 'Ya existe una cola para este diseño — armar una nueva la reemplaza por completo. ¿Continuar?'
                    : '¿Armar la cola de turnos con los jugadores seleccionados, en el orden en que fueron marcados?'
                }
                onConfirm={() => setQueueMutation.mutate()}
              />
              {setQueueMutation.isError && (
                <span className={styles.error}>
                  {setQueueMutation.error instanceof ApiError
                    ? setQueueMutation.error.message
                    : 'No se pudo armar la cola.'}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
