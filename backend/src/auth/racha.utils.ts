const OFFSET_HORAS_UTC = -3;
const MS_POR_HORA = 60 * 60 * 1000;
const MS_POR_DIA = 24 * MS_POR_HORA;

/** Fecha calendario (YYYY-MM-DD) en la zona horaria fija del clan (UTC-3). */
function fechaLocalYMD(fecha: Date): string {
  const desplazada = new Date(fecha.getTime() + OFFSET_HORAS_UTC * MS_POR_HORA);
  return desplazada.toISOString().slice(0, 10);
}

export interface EstadoRacha {
  rachaActual: number;
  rachaMaxima: number;
  ultimaFechaRacha: Date | null;
}

/**
 * Calcula la nueva racha a partir del estado actual y el instante de la
 * visita. Devuelve `null` si no hay nada que actualizar (el jugador ya
 * entró hoy, según el calendario UTC-3 del clan).
 */
export function calcularNuevaRacha(
  estado: EstadoRacha,
  ahora: Date,
): EstadoRacha | null {
  const hoy = fechaLocalYMD(ahora);
  const ultima = estado.ultimaFechaRacha
    ? fechaLocalYMD(estado.ultimaFechaRacha)
    : null;

  if (ultima === hoy) {
    return null;
  }

  const ayer = fechaLocalYMD(new Date(ahora.getTime() - MS_POR_DIA));
  const rachaActual = ultima === ayer ? estado.rachaActual + 1 : 1;

  return {
    rachaActual,
    rachaMaxima: Math.max(estado.rachaMaxima, rachaActual),
    ultimaFechaRacha: ahora,
  };
}
