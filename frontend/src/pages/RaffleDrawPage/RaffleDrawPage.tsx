import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  asignarPorRankingPremio,
  fetchSorteo,
  fetchSorteoParticipantes,
  sortearPremio,
  tirarAlAguaPremio,
} from '../../features/raffles/api';
import type { ParticipanteAzar, SorteoParticipantesResponse } from '../../types/raffle';
import { RouletteWheel } from '../../components/RouletteWheel/RouletteWheel';
import type { RouletteSegment } from '../../components/RouletteWheel/RouletteWheel.utils';
import { WinnerCelebrationModal } from '../../components/WinnerCelebrationModal/WinnerCelebrationModal';
import { Alert } from '../../components/Alert/Alert';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import { startSpinSound, stopSpinSound } from '../../lib/spinSound';
import styles from './RaffleDrawPage.module.scss';

interface Celebracion {
  premioNombre: string;
  barcoNombre: string;
  idCuenta: string;
}

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSegments(data: SorteoParticipantesResponse): RouletteSegment[] {
  if (data.tipo === 'AZAR') {
    return data.participantes.map((p) => ({
      id: p.shipId,
      label: `${p.nombreBarco} (${p.idCuenta})`,
      weight: 1,
    }));
  }
  if (data.tipo === 'TICKETS') {
    return data.participantes.map((p) => ({
      id: p.shipId,
      label: `${p.nombreBarco} (${p.idCuenta})`,
      weight: p.tickets,
    }));
  }
  return [];
}

export function RaffleDrawPage() {
  const { id } = useParams<{ id: string }>();
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();

  const [duracionSegundos, setDuracionSegundos] = useState(5);
  const [girando, setGirando] = useState(false);
  const [targetShipId, setTargetShipId] = useState<string | null>(null);
  const [celebracion, setCelebracion] = useState<Celebracion | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [alAguaInfo, setAlAguaInfo] = useState<{ actual: number; total: number } | null>(
    null,
  );

  const sorteoQuery = useQuery({
    queryKey: ['sorteo', id],
    queryFn: () => fetchSorteo(id ?? ''),
    enabled: !!id,
    retry: false,
  });

  const participantesQuery = useQuery({
    queryKey: ['sorteo-participantes', id],
    queryFn: () => fetchSorteoParticipantes(id ?? ''),
    enabled: !!id,
    retry: false,
  });

  const sortearMutation = useMutation({
    mutationFn: (premioId: string) => sortearPremio(id ?? '', premioId),
  });

  const asignarRankingMutation = useMutation({
    mutationFn: (premioId: string) => asignarPorRankingPremio(id ?? '', premioId),
  });

  const tirarAlAguaMutation = useMutation({
    mutationFn: (premioId: string) => tirarAlAguaPremio(id ?? '', premioId),
    onSuccess: invalidateAll,
  });

  function invalidateAll() {
    void queryClient.invalidateQueries({ queryKey: ['sorteo', id] });
    void queryClient.invalidateQueries({ queryKey: ['sorteo-participantes', id] });
    void queryClient.invalidateQueries({ queryKey: ['sorteos'] });
  }

  const authError =
    currentUserQuery.error instanceof ApiError && currentUserQuery.error.status === 401;
  const forbidden =
    currentUserQuery.error instanceof ApiError && currentUserQuery.error.status === 403;

  if (authError) {
    clearToken();
    return <p className={styles.message}>Tu sesión expiró, volvé a loguearte.</p>;
  }

  if (forbidden || !isAdminOrAbove(currentUserQuery.data?.rol)) {
    return <p className={styles.message}>Solo un administrador puede sortear premios.</p>;
  }

  if (!sorteoQuery.data || !participantesQuery.data) {
    return null;
  }

  const sorteo = sorteoQuery.data;
  const participantesData = participantesQuery.data;
  const participantesBase: ParticipanteAzar[] = participantesData.participantes;
  const participantePorShipId = new Map(
    participantesBase.map((p) => [p.shipId, p]),
  );
  const segments = buildSegments(participantesData);

  const ganadorPorPremio = new Map(
    sorteo.ganadores.map((ganador) => [ganador.premioId, ganador]),
  );
  const premiosPendientes = sorteo.premios.filter(
    (premio) => !ganadorPorPremio.has(premio.id),
  );
  const premiosAsignados = sorteo.premios.filter((premio) =>
    ganadorPorPremio.has(premio.id),
  );

  async function girarRuleta(premioId: string) {
    setErrorAccion(null);
    setGirando(true);
    setTargetShipId(null);
    setAlAguaInfo(null);

    const premio = sorteo.premios.find((p) => p.id === premioId);
    const cantidadAlAgua = premio?.cantidadAlAgua ?? 0;

    try {
      for (let i = 0; i < cantidadAlAgua; i++) {
        startSpinSound();
        const descartado = await sortearMutation.mutateAsync(premioId);
        setTargetShipId(descartado.shipId);
        await esperar(duracionSegundos * 1000);
        stopSpinSound();
        setAlAguaInfo({ actual: i + 1, total: cantidadAlAgua });
        await tirarAlAguaMutation.mutateAsync(premioId);
      }
      setAlAguaInfo(null);

      startSpinSound();
      const ganador = await sortearMutation.mutateAsync(premioId);
      setTargetShipId(ganador.shipId);

      setTimeout(() => {
        stopSpinSound();
        setGirando(false);
        const participante = participantePorShipId.get(ganador.shipId);
        setCelebracion({
          premioNombre: premio?.nombre ?? '',
          barcoNombre: participante?.nombreBarco ?? '',
          idCuenta: participante?.idCuenta ?? '',
        });
        invalidateAll();
      }, duracionSegundos * 1000);
    } catch (error) {
      stopSpinSound();
      setGirando(false);
      setAlAguaInfo(null);
      setErrorAccion(
        error instanceof ApiError ? error.message : 'No se pudo sortear el premio.',
      );
    }
  }

  async function asignarPorRanking(premioId: string) {
    setErrorAccion(null);
    try {
      const ganador = await asignarRankingMutation.mutateAsync(premioId);
      const participante = participantePorShipId.get(ganador.shipId);
      const premio = sorteo.premios.find((p) => p.id === premioId);
      setCelebracion({
        premioNombre: premio?.nombre ?? '',
        barcoNombre: participante?.nombreBarco ?? '',
        idCuenta: participante?.idCuenta ?? '',
      });
      invalidateAll();
    } catch (error) {
      setErrorAccion(
        error instanceof ApiError ? error.message : 'No se pudo asignar el premio.',
      );
    }
  }

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Sortear: {sorteo.titulo}</h1>
      </header>

      {errorAccion && <Alert variant="error">{errorAccion}</Alert>}

      <WinnerCelebrationModal
        open={!!celebracion}
        premioNombre={celebracion?.premioNombre ?? ''}
        barcoNombre={celebracion?.barcoNombre ?? ''}
        idCuenta={celebracion?.idCuenta ?? ''}
        onClose={() => setCelebracion(null)}
      />

      <section className={styles.section}>
        <h2>Premios pendientes</h2>
        {premiosPendientes.length === 0 && (
          <p className={styles.message}>Todos los premios ya tienen ganador.</p>
        )}
        <ul className={styles.premiosList}>
          {premiosPendientes.map((premio) => (
            <li key={premio.id} className={styles.premioItem}>
              <span>{premio.nombre}</span>
              {sorteo.tipo === 'RANKING' ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={asignarRankingMutation.isPending}
                  onClick={() => void asignarPorRanking(premio.id)}
                >
                  Asignar premio
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={girando}
                  onClick={() => void girarRuleta(premio.id)}
                >
                  Girar la ruleta
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {sorteo.tipo !== 'RANKING' && (
        <section className={styles.section}>
          <div className={styles.field}>
            <label htmlFor="duracion">Duración del giro (segundos)</label>
            <input
              id="duracion"
              type="number"
              min={2}
              max={30}
              value={duracionSegundos}
              onChange={(event) => setDuracionSegundos(Number(event.target.value))}
              disabled={girando}
            />
          </div>
          {alAguaInfo && (
            <p className={styles.alAgua}>
              ¡Al agua! ({alAguaInfo.actual}/{alAguaInfo.total})
            </p>
          )}
          <RouletteWheel
            segments={segments}
            spinning={girando}
            durationSeconds={duracionSegundos}
            targetId={targetShipId}
          />
        </section>
      )}

      {premiosAsignados.length > 0 && (
        <section className={styles.section}>
          <h2>Premios ya asignados</h2>
          <ul className={styles.premiosList}>
            {premiosAsignados.map((premio) => {
              const ganador = ganadorPorPremio.get(premio.id);
              if (!ganador) {
                return null;
              }
              return (
                <li key={premio.id} className={styles.premioItem}>
                  <span>
                    {premio.nombre} — {ganador.ship.nombre} ({ganador.ship.idCuenta})
                  </span>
                  <ConfirmDialog
                    trigger={
                      <button type="button" className="btn-danger">
                        Tirar al agua
                      </button>
                    }
                    title="Tirar al agua"
                    description={`¿Confirmás anular a "${ganador.ship.nombre}" como ganador de "${premio.nombre}"? Se podrá volver a sortear este premio.`}
                    confirmLabel="Tirar al agua"
                    variant="danger"
                    onConfirm={() => tirarAlAguaMutation.mutate(premio.id)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
