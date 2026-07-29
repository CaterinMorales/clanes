import { describe, expect, it } from 'vitest';
import { getRelevantSorteo } from './RaffleCountdown.utils';
import type { Sorteo } from '../../types/raffle';

function buildSorteo(overrides: Partial<Sorteo>): Sorteo {
  return {
    id: 'sorteo-1',
    titulo: 'Sorteo de prueba',
    descripcion: 'Reglas',
    imagenUrl: null,
    tipo: 'AZAR',
    estado: 'PUBLICADO',
    fechaInicio: '2026-01-01T00:00:00.000Z',
    incluirTodosLosBarcos: true,
    visibleParaJugadores: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    premios: [],
    participantes: [],
    reglasTicket: [],
    criteriosRanking: [],
    ganadores: [],
    ...overrides,
  };
}

describe('RaffleCountdown.utils', () => {
  it('devuelve null si no hay sorteos publicados/en curso', () => {
    const sorteos = [buildSorteo({ estado: 'BORRADOR' }), buildSorteo({ estado: 'FINALIZADO' })];

    expect(getRelevantSorteo(sorteos, Date.now())).toBeNull();
  });

  it('prioriza el sorteo pendiente más próximo a comenzar', () => {
    const now = new Date('2026-01-01T00:00:00.000Z').getTime();
    const lejano = buildSorteo({
      id: 'sorteo-lejano',
      fechaInicio: '2026-02-01T00:00:00.000Z',
    });
    const cercano = buildSorteo({
      id: 'sorteo-cercano',
      fechaInicio: '2026-01-02T00:00:00.000Z',
    });

    expect(getRelevantSorteo([lejano, cercano], now)?.id).toBe('sorteo-cercano');
  });

  it('si ya no queda ninguno pendiente, devuelve el más antiguo (ya en curso)', () => {
    const now = new Date('2026-03-01T00:00:00.000Z').getTime();
    const sorteoA = buildSorteo({
      id: 'sorteo-a',
      estado: 'EN_CURSO',
      fechaInicio: '2026-01-01T00:00:00.000Z',
    });
    const sorteoB = buildSorteo({
      id: 'sorteo-b',
      estado: 'EN_CURSO',
      fechaInicio: '2026-02-01T00:00:00.000Z',
    });

    expect(getRelevantSorteo([sorteoB, sorteoA], now)?.id).toBe('sorteo-a');
  });

  it('ignora sorteos en BORRADOR o FINALIZADO al elegir el relevante', () => {
    const now = new Date('2026-01-01T00:00:00.000Z').getTime();
    const borrador = buildSorteo({
      id: 'sorteo-borrador',
      estado: 'BORRADOR',
      fechaInicio: '2026-01-02T00:00:00.000Z',
    });
    const publicado = buildSorteo({
      id: 'sorteo-publicado',
      estado: 'PUBLICADO',
      fechaInicio: '2026-01-05T00:00:00.000Z',
    });

    expect(getRelevantSorteo([borrador, publicado], now)?.id).toBe('sorteo-publicado');
  });
});
