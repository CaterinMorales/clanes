import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlayerRafflesList } from './PlayerRafflesList';
import { fetchSorteosPublicados } from '../../features/raffles/api';
import type { Sorteo } from '../../types/raffle';

vi.mock('../../features/raffles/api', () => ({
  fetchSorteosPublicados: vi.fn(),
}));

const mockedFetchSorteosPublicados = vi.mocked(fetchSorteosPublicados);

const sorteo: Sorteo = {
  id: 'sorteo-1',
  titulo: 'Sorteo de temporada',
  descripcion: 'Reglas del sorteo',
  imagenUrl: null,
  tipo: 'TICKETS',
  estado: 'PUBLICADO',
  fechaInicio: '2026-08-01T12:00:00.000Z',
  incluirTodosLosBarcos: false,
  visibleParaJugadores: true,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
  premios: [],
  participantes: [],
  reglasTicket: [],
  criteriosRanking: [],
  ganadores: [],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <PlayerRafflesList />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('PlayerRafflesList', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('lista los sorteos publicados devueltos por la API', async () => {
    mockedFetchSorteosPublicados.mockResolvedValue([sorteo]);

    renderPage();

    expect(await screen.findByText('Sorteo de temporada')).toBeInTheDocument();
    expect(screen.getByText('Por tickets')).toBeInTheDocument();
    expect(screen.getByText('Publicado')).toBeInTheDocument();
  });

  it('cada fila enlaza a la ruta de detalle correcta', async () => {
    mockedFetchSorteosPublicados.mockResolvedValue([sorteo]);

    renderPage();

    const link = await screen.findByRole('link', {
      name: 'Sorteo de temporada',
    });
    expect(link).toHaveAttribute('href', '/sorteos/sorteo-1');
  });

  it('muestra un mensaje cuando no hay sorteos publicados', async () => {
    mockedFetchSorteosPublicados.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText('Todavía no hay sorteos publicados.'),
    ).toBeInTheDocument();
  });

  it('muestra un mensaje de error si no se pudieron cargar los sorteos', async () => {
    mockedFetchSorteosPublicados.mockRejectedValue(new Error('fail'));

    renderPage();

    expect(
      await screen.findByText('No se pudieron cargar los sorteos.'),
    ).toBeInTheDocument();
  });
});
