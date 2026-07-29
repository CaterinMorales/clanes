import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RaffleTopRanking } from './RaffleTopRanking';
import { fetchSorteoParticipantes } from '../../features/raffles/api';
import type { Sorteo, SorteoParticipantesResponse } from '../../types/raffle';

vi.mock('../../features/raffles/api', () => ({
  fetchSorteoParticipantes: vi.fn(),
}));

const mockedFetchSorteoParticipantes = vi.mocked(fetchSorteoParticipantes);

function buildSorteo(overrides: Partial<Sorteo>): Sorteo {
  return {
    id: 'sorteo-1',
    titulo: 'Sorteo de temporada',
    descripcion: 'Reglas',
    imagenUrl: null,
    tipo: 'TICKETS',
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

function renderComponent(sorteos: Sorteo[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RaffleTopRanking sorteos={sorteos} />
    </QueryClientProvider>,
  );
}

describe('RaffleTopRanking', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el top 10 ordenado para un sorteo TICKETS', async () => {
    const sorteo = buildSorteo({ tipo: 'TICKETS' });
    const participantes: SorteoParticipantesResponse = {
      tipo: 'TICKETS',
      participantes: Array.from({ length: 12 }, (_, index) => ({
        shipId: `ship-${index + 1}`,
        nombreBarco: `Barco ${index + 1}`,
        idCuenta: `${index + 1}`,
        tickets: 12 - index,
        faltanParaProximoTicket: [],
        progresoProximoTicket: [],
      })),
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderComponent([sorteo]);

    expect(
      await screen.findByText('Top 10 — Sorteo de temporada'),
    ).toBeInTheDocument();
    expect(screen.getByText('Barco 1')).toBeInTheDocument();
    expect(screen.getByText('12 ticket(s)')).toBeInTheDocument();
    expect(screen.queryByText('Barco 11')).not.toBeInTheDocument();
    expect(screen.queryByText('Barco 12')).not.toBeInTheDocument();
  });

  it('muestra el top 10 con el valor de la métrica para un sorteo RANKING', async () => {
    const sorteo = buildSorteo({ tipo: 'RANKING' });
    const participantes: SorteoParticipantesResponse = {
      tipo: 'RANKING',
      participantes: [
        { shipId: 'ship-1', nombreBarco: 'Barco 1', idCuenta: '1', valor: 5 },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderComponent([sorteo]);

    expect(await screen.findByText('Barco 1')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('no muestra nada para un sorteo AZAR', () => {
    const sorteo = buildSorteo({ tipo: 'AZAR' });

    renderComponent([sorteo]);

    expect(mockedFetchSorteoParticipantes).not.toHaveBeenCalled();
    expect(screen.queryByText(/Top 10/)).not.toBeInTheDocument();
  });

  it('no muestra nada si no hay ningún sorteo vigente', () => {
    renderComponent([]);

    expect(mockedFetchSorteoParticipantes).not.toHaveBeenCalled();
    expect(screen.queryByText(/Top 10/)).not.toBeInTheDocument();
  });

  it('no muestra nada si todavía no hay participantes', async () => {
    const sorteo = buildSorteo({ tipo: 'TICKETS' });
    mockedFetchSorteoParticipantes.mockResolvedValue({
      tipo: 'TICKETS',
      participantes: [],
    });

    const { container } = renderComponent([sorteo]);

    await waitFor(() => {
      expect(mockedFetchSorteoParticipantes).toHaveBeenCalled();
    });
    expect(container).toBeEmptyDOMElement();
  });
});
