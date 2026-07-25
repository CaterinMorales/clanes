import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { act } from 'react';
import { EventCountdown } from './EventCountdown';
import type { EventRow } from '../../features/events/api';

function buildEvent(overrides: Partial<EventRow>): EventRow {
  return {
    id: 'event-1',
    nombre: 'Guerra de clanes',
    fechaInicio: '2026-01-01T00:00:00.000Z',
    fechaFin: null,
    estado: 'PROXIMAMENTE',
    designs: [],
    ...overrides,
  };
}

describe('EventCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el tiempo restante para el inicio del próximo evento', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    const evento = buildEvent({
      fechaInicio: '2026-01-01T01:00:00.000Z',
      fechaFin: '2026-01-01T03:00:00.000Z',
    });

    render(<EventCountdown events={[evento]} />);

    expect(screen.getByText('Guerra de clanes')).toBeInTheDocument();
    expect(screen.getByText('Comienza en')).toBeInTheDocument();
    expect(screen.getByText('01h 00m 00s')).toBeInTheDocument();
  });

  it('al cruzar la fecha de inicio, cambia a mostrar el tiempo restante hasta el fin', () => {
    vi.setSystemTime(new Date('2026-01-01T00:59:00.000Z'));
    const evento = buildEvent({
      fechaInicio: '2026-01-01T01:00:00.000Z',
      fechaFin: '2026-01-01T03:00:00.000Z',
    });

    render(<EventCountdown events={[evento]} />);

    expect(screen.getByText('Comienza en')).toBeInTheDocument();

    act(() => {
      vi.setSystemTime(new Date('2026-01-01T01:00:30.000Z'));
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText('Finaliza en')).toBeInTheDocument();
    expect(screen.getByText('01h 59m 29s')).toBeInTheDocument();
  });

  it('muestra un mensaje si no hay eventos próximos', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    render(<EventCountdown events={[]} />);

    expect(
      screen.getByText('No hay eventos próximos programados.'),
    ).toBeInTheDocument();
  });
});
