import { describe, expect, it } from 'vitest';
import { utcIsoToZonedDateTime, zonedDateTimeToUtcIso } from './timezone';

describe('zonedDateTimeToUtcIso', () => {
  it('interpreta la fecha/hora tal cual cuando la zona es UTC', () => {
    const result = zonedDateTimeToUtcIso('2026-08-01', '15:00', 'UTC');
    expect(result).toBe('2026-08-01T15:00:00.000Z');
  });

  it('convierte correctamente una zona de offset fijo sin horario de verano (Colombia, GMT-5)', () => {
    const result = zonedDateTimeToUtcIso(
      '2026-08-01',
      '10:00',
      'America/Bogota',
    );
    // 10:00 en GMT-5 equivale a 15:00 UTC.
    expect(result).toBe('2026-08-01T15:00:00.000Z');
  });

  it('convierte correctamente una zona adelantada respecto a UTC (España, verano GMT+2)', () => {
    const result = zonedDateTimeToUtcIso(
      '2026-08-01',
      '17:00',
      'Europe/Madrid',
    );
    // en agosto España está en horario de verano (GMT+2): 17:00 local = 15:00 UTC.
    expect(result).toBe('2026-08-01T15:00:00.000Z');
  });

  it('respeta el cambio de horario de verano al convertir la misma zona en distintas épocas del año', () => {
    // España en enero está en GMT+1 (sin horario de verano).
    const invierno = zonedDateTimeToUtcIso(
      '2026-01-15',
      '16:00',
      'Europe/Madrid',
    );
    expect(invierno).toBe('2026-01-15T15:00:00.000Z');
  });
});

describe('utcIsoToZonedDateTime', () => {
  it('devuelve la misma fecha/hora cuando la zona es UTC', () => {
    const result = utcIsoToZonedDateTime('2026-08-01T15:00:00.000Z', 'UTC');
    expect(result).toEqual({ fecha: '2026-08-01', hora: '15:00' });
  });

  it('convierte un instante UTC a la hora de pared de Colombia (GMT-5)', () => {
    const result = utcIsoToZonedDateTime(
      '2026-08-01T15:00:00.000Z',
      'America/Bogota',
    );
    expect(result).toEqual({ fecha: '2026-08-01', hora: '10:00' });
  });

  it('es la inversa exacta de zonedDateTimeToUtcIso para el mismo instante en distintas zonas', () => {
    const iso = zonedDateTimeToUtcIso('2026-08-01', '17:00', 'Europe/Madrid');
    const result = utcIsoToZonedDateTime(iso, 'Europe/Madrid');
    expect(result).toEqual({ fecha: '2026-08-01', hora: '17:00' });
  });
});
