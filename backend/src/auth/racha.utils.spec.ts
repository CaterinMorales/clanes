import { calcularNuevaRacha } from './racha.utils';

describe('calcularNuevaRacha', () => {
  it('primer ingreso (sin racha previa) arranca la racha en 1', () => {
    const resultado = calcularNuevaRacha(
      { rachaActual: 0, rachaMaxima: 0, ultimaFechaRacha: null },
      new Date('2026-07-10T15:00:00.000Z'),
    );

    expect(resultado).toEqual({
      rachaActual: 1,
      rachaMaxima: 1,
      ultimaFechaRacha: new Date('2026-07-10T15:00:00.000Z'),
    });
  });

  it('día consecutivo incrementa la racha actual y actualiza la máxima', () => {
    const resultado = calcularNuevaRacha(
      {
        rachaActual: 4,
        rachaMaxima: 4,
        ultimaFechaRacha: new Date('2026-07-09T14:00:00.000Z'),
      },
      new Date('2026-07-10T15:00:00.000Z'),
    );

    expect(resultado).toEqual({
      rachaActual: 5,
      rachaMaxima: 5,
      ultimaFechaRacha: new Date('2026-07-10T15:00:00.000Z'),
    });
  });

  it('mismo día calendario (UTC-3) repetido no cambia nada — devuelve null', () => {
    const resultado = calcularNuevaRacha(
      {
        rachaActual: 3,
        rachaMaxima: 3,
        // 2026-07-10T01:00:00Z equivale a 2026-07-09 22:00 en UTC-3
        ultimaFechaRacha: new Date('2026-07-10T01:00:00.000Z'),
      },
      // 2026-07-10T02:30:00Z equivale a 2026-07-09 23:30 en UTC-3, mismo día
      new Date('2026-07-10T02:30:00.000Z'),
    );

    expect(resultado).toBeNull();
  });

  it('un salto de más de un día resetea la racha a 1, sin bajar la máxima', () => {
    const resultado = calcularNuevaRacha(
      {
        rachaActual: 10,
        rachaMaxima: 10,
        ultimaFechaRacha: new Date('2026-07-01T12:00:00.000Z'),
      },
      new Date('2026-07-10T12:00:00.000Z'),
    );

    expect(resultado).toEqual({
      rachaActual: 1,
      rachaMaxima: 10,
      ultimaFechaRacha: new Date('2026-07-10T12:00:00.000Z'),
    });
  });

  it('respeta el corte de día en UTC-3, no en UTC', () => {
    // 2026-07-09T23:30:00Z equivale a 2026-07-09 20:30 en UTC-3 (mismo día que "ayer" en UTC-3)
    const ultimaFechaRacha = new Date('2026-07-09T23:30:00.000Z');
    // 2026-07-10T02:30:00Z equivale a 2026-07-09 23:30 en UTC-3 — sigue siendo el mismo día
    const ahoraMismoDiaUtc3 = new Date('2026-07-10T02:30:00.000Z');

    const resultado = calcularNuevaRacha(
      { rachaActual: 2, rachaMaxima: 2, ultimaFechaRacha },
      ahoraMismoDiaUtc3,
    );

    expect(resultado).toBeNull();
  });
});
