import type { EventRow } from '../../features/events/api';

export interface RelevantEvent {
  event: EventRow;
  fase: 'inicio' | 'fin';
  objetivo: string;
}

export function getRelevantEvent(
  events: EventRow[],
  now: number,
): RelevantEvent | null {
  const enCurso = events
    .filter(
      (event) =>
        event.fechaFin &&
        new Date(event.fechaInicio).getTime() <= now &&
        new Date(event.fechaFin).getTime() >= now,
    )
    .sort(
      (a, b) =>
        new Date(a.fechaFin as string).getTime() -
        new Date(b.fechaFin as string).getTime(),
    )[0];

  if (enCurso) {
    return { event: enCurso, fase: 'fin', objetivo: enCurso.fechaFin as string };
  }

  const proximo = events
    .filter((event) => new Date(event.fechaInicio).getTime() > now)
    .sort(
      (a, b) =>
        new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime(),
    )[0];

  if (proximo) {
    return { event: proximo, fase: 'inicio', objetivo: proximo.fechaInicio };
  }

  return null;
}

export function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (value: number) => value.toString().padStart(2, '0');

  return days > 0
    ? `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
    : `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}
