import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EventsPage } from './EventsPage';
import { fetchCurrentUser } from '../../features/users/api';
import { fetchEvents } from '../../features/events/api';
import type { EventRow } from '../../features/events/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/events/api', () => ({
  fetchEvents: vi.fn(),
  createEvent: vi.fn(),
  createDesign: vi.fn(),
  fetchDesignPending: vi.fn(),
  fetchDesignWinners: vi.fn(),
  markDesignWinners: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchEvents = vi.mocked(fetchEvents);

const jugador: User = {
  id: 'user-jugador',
  email: 'jugador@example.com',
  nombre: 'Jugador',
  googleId: 'google-jugador',
  rol: 'JUGADOR',
  estado: 'APROBADO',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const eventoEnCurso: EventRow = {
  id: 'event-1',
  nombre: 'Guerra en curso',
  fechaInicio: '2026-01-01T00:00:00.000Z',
  fechaFin: null,
  estado: 'EN_CURSO',
  designs: [],
};

const eventoFinalizado: EventRow = {
  id: 'event-2',
  nombre: 'Guerra finalizada',
  fechaInicio: '2025-01-01T00:00:00.000Z',
  fechaFin: '2025-01-02T00:00:00.000Z',
  estado: 'FINALIZADO',
  designs: [],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <EventsPage />
    </QueryClientProvider>,
  );
}

describe('EventsPage', () => {
  it('muestra el estado de cada evento con su etiqueta', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchEvents.mockResolvedValue([eventoEnCurso]);

    renderPage();

    expect(await screen.findByText('Guerra en curso')).toBeInTheDocument();
    expect(screen.getByText('En curso')).toBeInTheDocument();
  });

  it('por defecto no pide eventos finalizados; al activar "Ver finalizados" los vuelve a pedir incluyéndolos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchEvents.mockResolvedValueOnce([eventoEnCurso]);
    mockedFetchEvents.mockResolvedValueOnce([eventoEnCurso, eventoFinalizado]);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Guerra en curso');
    expect(mockedFetchEvents).toHaveBeenCalledWith(false);

    await user.click(screen.getByLabelText('Ver finalizados'));

    await waitFor(() => {
      expect(mockedFetchEvents).toHaveBeenCalledWith(true);
    });
    expect(await screen.findByText('Guerra finalizada')).toBeInTheDocument();
    expect(screen.getByText('Finalizado')).toBeInTheDocument();
  });
});
