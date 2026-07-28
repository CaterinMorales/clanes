import type { Sorteo } from '../../types/raffle';

/**
 * El sorteo `PUBLICADO`/`EN_CURSO` más próximo a comenzar (o ya en curso),
 * para destacar en Inicio. A diferencia de `EventCountdown`, un sorteo solo
 * tiene una fecha objetivo (`fechaInicio`), no una fase de inicio/fin.
 */
export function getRelevantSorteo(sorteos: Sorteo[], now: number): Sorteo | null {
  const publicados = sorteos
    .filter((sorteo) => sorteo.estado === 'PUBLICADO' || sorteo.estado === 'EN_CURSO')
    .sort(
      (a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime(),
    );

  if (publicados.length === 0) {
    return null;
  }

  const pendiente = publicados.find(
    (sorteo) => new Date(sorteo.fechaInicio).getTime() > now,
  );

  return pendiente ?? publicados[0];
}
