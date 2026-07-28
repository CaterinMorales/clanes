export interface RouletteSegment {
  id: string;
  label: string;
  weight: number;
}

/**
 * `conic-gradient` con un color por segmento, proporcional a su peso
 * (cantidad de tickets en TICKETS, 1 para todos en AZAR).
 */
export function buildConicGradient(
  segments: RouletteSegment[],
  colors: string[],
): string {
  if (segments.length === 0 || colors.length === 0) {
    return 'transparent';
  }

  const total = segments.reduce((sum, segment) => sum + segment.weight, 0) || 1;
  let acumulado = 0;

  const stops = segments.map((segment, index) => {
    const inicio = (acumulado / total) * 360;
    acumulado += segment.weight;
    const fin = (acumulado / total) * 360;
    const color = colors[index % colors.length];
    return `${color} ${inicio}deg ${fin}deg`;
  });

  return `conic-gradient(${stops.join(', ')})`;
}

/**
 * Ángulo de rotación final para que el segmento del ganador (ya decidido por
 * el backend) quede bajo el puntero fijo, sumando vueltas completas extra
 * solo como efecto visual del giro.
 */
export function computeTargetRotation(
  segments: RouletteSegment[],
  targetId: string,
  extraTurns = 5,
): number {
  const total = segments.reduce((sum, segment) => sum + segment.weight, 0) || 1;
  let acumulado = 0;

  for (const segment of segments) {
    const inicio = acumulado;
    acumulado += segment.weight;
    if (segment.id === targetId) {
      const anguloMedio = ((inicio + segment.weight / 2) / total) * 360;
      return extraTurns * 360 - anguloMedio;
    }
  }

  return extraTurns * 360;
}
