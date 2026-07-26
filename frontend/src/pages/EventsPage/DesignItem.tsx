import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createWinClaim,
  fetchDesignPending,
  fetchDesignQueue,
  fetchDesignWinners,
  fetchWinClaims,
  joinDesignQueue,
  markDesignWinners,
  removeFromDesignQueue,
  resolveDesignTurn,
  resolveWinClaim,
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
  currentUserId?: string;
}

export function DesignItem({ design, isAdmin, currentUserId }: DesignItemProps) {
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
  const [showClaims, setShowClaims] = useState(false);
  const [claimedShipIds, setClaimedShipIds] = useState<string[]>([]);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>(
    {},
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

  const claimsQuery = useQuery({
    queryKey: ['design-claims', design.id],
    queryFn: () => fetchWinClaims(design.id),
    enabled: isAdmin && showClaims,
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

  const joinQueueMutation = useMutation({
    mutationFn: (shipId: string) => joinDesignQueue(design.id, shipId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
    },
  });

  const createClaimMutation = useMutation({
    mutationFn: (shipId: string) => createWinClaim(design.id, shipId),
    onSuccess: (_data, shipId) => {
      setClaimedShipIds((prev) => [...prev, shipId]);
    },
  });

  const resolveClaimMutation = useMutation({
    mutationFn: ({
      claimId,
      aprobar,
      motivoRechazo,
    }: {
      claimId: string;
      aprobar: boolean;
      motivoRechazo?: string;
    }) => resolveWinClaim(design.id, claimId, { aprobar, motivoRechazo }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['design-claims', design.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['design-queue', design.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['design-winners', design.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ['design-pending', design.id],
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
          {isAdmin && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowClaims((prev) => !prev)}
            >
              {showClaims ? 'Ocultar reclamos' : 'Reclamos pendientes'}
            </button>
          )}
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
                  {!isAdmin && jugador.userId === currentUserId && (
                    <span className={styles.designActions}>
                      <button
                        type="button"
                        className="btn-ghost"
                        disabled={joinQueueMutation.isPending}
                        onClick={() => joinQueueMutation.mutate(jugador.shipId)}
                      >
                        Unirme a la cola de turnos
                      </button>
                      {claimedShipIds.includes(jugador.shipId) ? (
                        <span className={styles.message}>
                          Reporte enviado, pendiente de aprobación.
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={createClaimMutation.isPending}
                          onClick={() =>
                            createClaimMutation.mutate(jugador.shipId)
                          }
                        >
                          Reportar que gané
                        </button>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
          {joinQueueMutation.isError && (
            <Alert variant="error">
              {joinQueueMutation.error instanceof ApiError
                ? joinQueueMutation.error.message
                : 'No se pudo unir a la cola.'}
            </Alert>
          )}
          {createClaimMutation.isError && (
            <Alert variant="error">
              {createClaimMutation.error instanceof ApiError
                ? createClaimMutation.error.message
                : 'No se pudo enviar el reporte.'}
            </Alert>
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
                  {!isAdmin && jugador.userId === currentUserId && (
                    <ConfirmDialog
                      trigger={
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={removeFromQueueMutation.isPending}
                        >
                          Salir de la cola
                        </button>
                      }
                      title="Salir de la cola de turnos"
                      description="¿Seguro que querés salir de la cola de turnos con esta cuenta?"
                      confirmLabel="Salir"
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

      {isAdmin && showClaims && (
        <div className={styles.pendingList}>
          {claimsQuery.isLoading && <p className={styles.message}>Cargando…</p>}
          {claimsQuery.data && claimsQuery.data.length === 0 && (
            <p className={styles.message}>No hay reclamos pendientes.</p>
          )}
          {claimsQuery.data && claimsQuery.data.length > 0 && (
            <ol>
              {claimsQuery.data.map((reclamo) => (
                <li key={reclamo.claimId}>
                  {reclamo.nombreBarco}
                  <span className={styles.designActions}>
                    <ConfirmDialog
                      trigger={
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={resolveClaimMutation.isPending}
                        >
                          Aprobar
                        </button>
                      }
                      title="Aprobar reclamo de victoria"
                      description={`¿Confirmás que ${reclamo.nombreBarco} ganó este diseño?`}
                      confirmLabel="Aprobar"
                      onConfirm={() =>
                        resolveClaimMutation.mutate({
                          claimId: reclamo.claimId,
                          aprobar: true,
                        })
                      }
                    />
                    <input
                      type="text"
                      placeholder="Motivo de rechazo"
                      value={rejectReasons[reclamo.claimId] ?? ''}
                      onChange={(event) =>
                        setRejectReasons((prev) => ({
                          ...prev,
                          [reclamo.claimId]: event.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={
                        resolveClaimMutation.isPending ||
                        !rejectReasons[reclamo.claimId]?.trim()
                      }
                      onClick={() =>
                        resolveClaimMutation.mutate({
                          claimId: reclamo.claimId,
                          aprobar: false,
                          motivoRechazo: rejectReasons[reclamo.claimId],
                        })
                      }
                    >
                      Rechazar
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
          {resolveClaimMutation.isError && (
            <Alert variant="error">
              {resolveClaimMutation.error instanceof ApiError
                ? resolveClaimMutation.error.message
                : 'No se pudo resolver el reclamo.'}
            </Alert>
          )}
        </div>
      )}
    </li>
  );
}
