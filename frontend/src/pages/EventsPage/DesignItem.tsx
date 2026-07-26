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
import { Alert } from '../../components/Alert/Alert';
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
  const [selectedShipIds, setSelectedShipIds] = useState<string[]>([]);
  const [showQueue, setShowQueue] = useState(false);
  const [showQueueForm, setShowQueueForm] = useState(false);
  const [selectedQueueShipIds, setSelectedQueueShipIds] = useState<string[]>(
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
    mutationFn: () => markDesignWinners(design.id, selectedShipIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-pending', design.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['design-winners', design.id],
      });
      setSelectedShipIds([]);
      setShowWinnersForm(false);
    },
  });

  const setQueueMutation = useMutation({
    mutationFn: () => setDesignQueue(design.id, selectedQueueShipIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
      setSelectedQueueShipIds([]);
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
    mutationFn: (shipId: string) => removeFromDesignQueue(design.id, shipId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
    },
  });

  const jugadoresPendientes = (pendingQuery.data ?? []).map(
    (jugador) => [jugador.shipId, jugador.nombreBarco] as const,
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
            className="btn-ghost"
            onClick={() => setShowPending((prev) => !prev)}
          >
            {showPending ? 'Ocultar pendientes' : 'Ver pendientes'}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowWinnersList((prev) => !prev)}
          >
            {showWinnersList ? 'Ocultar ganadores' : 'Ver ganadores'}
          </button>
          {isAdmin && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowWinnersForm((prev) => !prev)}
            >
              {showWinnersForm ? 'Cancelar' : 'Marcar ganadores'}
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowQueue((prev) => !prev)}
          >
            {showQueue ? 'Ocultar cola de turnos' : 'Ver cola de turnos'}
          </button>
        </div>
      </div>

      {showPending && (
        <div className={styles.pendingList}>
          {pendingQuery.isLoading && <p className={styles.message}>Cargando…</p>}
          {pendingQuery.data && pendingQuery.data.length === 0 && (
            <p className={styles.message}>
              No quedan cuentas pendientes de ganar este diseño.
            </p>
          )}
          {pendingQuery.data && pendingQuery.data.length > 0 && (
            <ol>
              {pendingQuery.data.map((jugador) => (
                <li key={jugador.shipId}>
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
                <li key={jugador.shipId}>{jugador.nombreBarco}</li>
              ))}
            </ol>
          )}
        </div>
      )}

      {isAdmin && showWinnersForm && (
        <div className={styles.winnersForm}>
          <div className={styles.playersList}>
            {jugadoresPendientes.map(([shipId, nombreBarco]) => (
              <label key={shipId} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={selectedShipIds.includes(shipId)}
                  onChange={(event) => {
                    setSelectedShipIds((prev) =>
                      event.target.checked
                        ? [...prev, shipId]
                        : prev.filter((id) => id !== shipId),
                    );
                  }}
                />
                {nombreBarco}
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={mutation.isPending || selectedShipIds.length === 0}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Marcando…' : 'Confirmar ganadores'}
          </button>
          {mutation.isError && (
            <Alert variant="error">
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo marcar a los ganadores.'}
            </Alert>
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
                <li key={jugador.shipId}>
                  {jugador.nombreBarco}
                  {index === 0 && (
                    <>
                      {' '}
                      <strong>— turno actual</strong>
                      {isAdmin && (
                        <span className={styles.designActions}>
                          <ConfirmDialog
                            trigger={
                              <button
                                type="button"
                                className="btn-primary"
                                disabled={resolveTurnMutation.isPending}
                              >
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
                            className="btn-secondary"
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
                          className="btn-secondary"
                          disabled={removeFromQueueMutation.isPending}
                        >
                          Quitar de la cola
                        </button>
                      }
                      title="Quitar cuenta de la cola"
                      description={`¿Seguro que querés sacar a ${jugador.nombreBarco} de la cola de turnos?`}
                      confirmLabel="Quitar"
                      variant="danger"
                      onConfirm={() =>
                        removeFromQueueMutation.mutate(jugador.shipId)
                      }
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
          {resolveTurnMutation.isError && (
            <Alert variant="error">
              {resolveTurnMutation.error instanceof ApiError
                ? resolveTurnMutation.error.message
                : 'No se pudo resolver el turno.'}
            </Alert>
          )}

          {isAdmin && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowQueueForm((prev) => !prev)}
            >
              {showQueueForm ? 'Cancelar' : 'Armar cola'}
            </button>
          )}

          {isAdmin && showQueueForm && (
            <div className={styles.winnersForm}>
              <div className={styles.playersList}>
                {jugadoresPendientes.map(([shipId, nombreBarco]) => (
                  <label key={shipId} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={selectedQueueShipIds.includes(shipId)}
                      onChange={(event) => {
                        setSelectedQueueShipIds((prev) =>
                          event.target.checked
                            ? [...prev, shipId]
                            : prev.filter((id) => id !== shipId),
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
                    className="btn-primary"
                    disabled={
                      setQueueMutation.isPending ||
                      selectedQueueShipIds.length === 0
                    }
                  >
                    {setQueueMutation.isPending ? 'Armando…' : 'Confirmar cola'}
                  </button>
                }
                title="Armar cola de turnos"
                description={
                  queueQuery.data && queueQuery.data.length > 0
                    ? 'Ya existe una cola para este diseño — armar una nueva la reemplaza por completo. ¿Continuar?'
                    : '¿Armar la cola de turnos con las cuentas seleccionadas, en el orden en que fueron marcadas?'
                }
                onConfirm={() => setQueueMutation.mutate()}
              />
              {setQueueMutation.isError && (
                <Alert variant="error">
                  {setQueueMutation.error instanceof ApiError
                    ? setQueueMutation.error.message
                    : 'No se pudo armar la cola.'}
                </Alert>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
