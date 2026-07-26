export interface TimeZoneOption {
  value: string;
  label: string;
}

export const TIME_ZONE_OPTIONS: TimeZoneOption[] = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/Mexico_City', label: 'México (GMT-6)' },
  { value: 'America/Bogota', label: 'Colombia / Perú / Ecuador (GMT-5)' },
  { value: 'America/Caracas', label: 'Venezuela / Bolivia (GMT-4)' },
  {
    value: 'America/Santiago',
    label: 'Chile (GMT-3/-4 según horario de verano)',
  },
  {
    value: 'America/Argentina/Buenos_Aires',
    label: 'Argentina / Uruguay (GMT-3)',
  },
  { value: 'America/Sao_Paulo', label: 'Brasil (GMT-3)' },
  { value: 'Europe/Madrid', label: 'España (GMT+1/+2 según horario de verano)' },
];

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function getUtcOffsetMinutes(timeZone: string, date: Date): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const values: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      values[part.type] = part.value;
    }
  }

  const asUtc = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
    Number(values.second),
  );

  return (asUtc - date.getTime()) / 60000;
}

/**
 * Convierte una fecha/hora "de pared" (tal como la escribe el admin, sin
 * información de zona) al instante UTC real que representa en `timeZone`.
 * Aproximación de dos pasadas: el offset puede variar en un minuto en el
 * instante exacto de una transición de horario de verano, caso que no se
 * intenta resolver con precisión perfecta.
 */
export function zonedDateTimeToUtcIso(
  fecha: string,
  hora: string,
  timeZone: string,
): string {
  const supuestoUtc = new Date(`${fecha}T${hora}:00Z`);
  const offsetMinutos = getUtcOffsetMinutes(timeZone, supuestoUtc);
  const real = new Date(supuestoUtc.getTime() - offsetMinutos * 60000);
  return real.toISOString();
}

/**
 * Conversión inversa a `zonedDateTimeToUtcIso`: dado un instante UTC ya
 * guardado, devuelve la fecha/hora de pared equivalente en `timeZone`, en el
 * formato que esperan los inputs `type="date"`/`type="time"`.
 */
export function utcIsoToZonedDateTime(
  isoUtc: string,
  timeZone: string,
): { fecha: string; hora: string } {
  const date = new Date(isoUtc);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const values: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      values[part.type] = part.value;
    }
  }

  return {
    fecha: `${values.year}-${values.month}-${values.day}`,
    hora: `${values.hour}:${values.minute}`,
  };
}
