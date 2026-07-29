import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RaffleDrawPage } from './RaffleDrawPage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  asignarPorRankingPremio,
  fetchSorteo,
  fetchSorteoParticipantes,
  sortearPremio,
  tirarAlAguaPremio,
} from '../../features/raffles/api';
import type { Sorteo, SorteoParticipantesResponse } from '../../types/raffle';
import type { User } from '../../types/user';
import { ApiError } from '../../lib/api';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/raffles/api', () => ({
  fetchSorteo: vi.fn(),
  fetchSorteoParticipantes: vi.fn(),
  sortearPremio: vi.fn(),
  tirarAlAguaPremio: vi.fn(),
  asignarPorRankingPremio: vi.fn(),
}));
vi.mock('../../lib/spinSound', () => ({
  startSpinSound: vi.fn(),
  stopSpinSound: vi.fn(),
}));

// Mismo patrón que el resto del proyecto: se mockea el ConfirmDialog para
// probar la lógica de esta pantalla, no la mecánica de Radix.
vi.mock('../../components/ConfirmDialog/ConfirmDialog', () => ({
  ConfirmDialog: ({
    trigger,
    onConfirm,
  }: {
    trigger: React.ReactNode;
    onConfirm: () => void;
  }) => <span onClick={onConfirm}>{trigger}</span>,
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchSorteo = vi.mocked(fetchSorteo);
const mockedFetchSorteoParticipantes = vi.mocked(fetchSorteoParticipantes);
const mockedSortearPremio = vi.mocked(sortearPremio);
const mockedTirarAlAguaPremio = vi.mocked(tirarAlAguaPremio);
const mockedAsignarPorRankingPremio = vi.mocked(asignarPorRankingPremio);

const admin: User = {
  id: 'user-admin',
  email: 'admin@example.com',
  nombre: 'Admin',
  googleId: 'google-admin',
  rol: 'ADMIN',
  estado: 'APROBADO',
  onboardingVisto: true,
  rachaActual: 0,
  rachaMaxima: 0,
  ultimaFechaRacha: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const jugador: User = { ...admin, id: 'user-1', rol: 'JUGADOR' };

const sorteoAzar: Sorteo = {
  id: 'sorteo-1',
  titulo: 'Sorteo de temporada',
  descripcion: 'Reglas',
  imagenUrl: null,
  tipo: 'AZAR',
  estado: 'PUBLICADO',
  fechaInicio: '2026-01-01T00:00:00.000Z',
  incluirTodosLosBarcos: true,
  visibleParaJugadores: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  premios: [
    {
      id: 'premio-1',
      nombre: 'Cofre legendario',
      descripcion: null,
      imagenUrl: null,
      orden: 0,
      cantidadAlAgua: 0,
    },
  ],
  participantes: [],
  reglasTicket: [],
  criteriosRanking: [],
  ganadores: [],
};

const participantesAzar: SorteoParticipantesResponse = {
  tipo: 'AZAR',
  participantes: [
    { shipId: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027' },
    { shipId: 'ship-2', nombreBarco: 'chilenitaa', idCuenta: '3109' },
  ],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/sorteos/sorteo-1/sortear']}>
        <Routes>
          <Route path="/sorteos/:id/sortear" element={<RaffleDrawPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RaffleDrawPage', () => {
  beforeEach(() => {
    // shouldAdvanceTime: los timers reales de testing-library (waitFor/findBy)
    // siguen avanzando solos; los setTimeout propios de la pantalla (el
    // giro de la ruleta) se controlan a mano con advanceTimersByTime.
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('bloquea el acceso a un jugador que no es admin', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchSorteo.mockResolvedValue(sorteoAzar);
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);

    renderPage();

    expect(
      await screen.findByText('Solo un administrador puede sortear premios.'),
    ).toBeInTheDocument();
  });

  it('muestra los premios pendientes con el botón de girar la ruleta', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue(sorteoAzar);
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);

    renderPage();

    expect(await screen.findByText('Cofre legendario')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Girar la ruleta' }),
    ).toBeInTheDocument();
  });

  it('gira la ruleta, sortea el premio y muestra la celebración tras la duración configurada', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue(sorteoAzar);
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);
    mockedSortearPremio.mockResolvedValue({
      id: 'ganador-1',
      sorteoId: 'sorteo-1',
      premioId: 'premio-1',
      shipId: 'ship-2',
      fecha: '2026-01-01T00:00:00.000Z',
      estado: 'VALIDO',
    });

    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));

    await waitFor(() => {
      expect(mockedSortearPremio).toHaveBeenCalledWith('sorteo-1', 'premio-1');
    });

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(await screen.findByText('🎉 ¡Tenemos ganador! 🎉')).toBeInTheDocument();
    expect(screen.getAllByText('chilenitaa')[0]).toBeInTheDocument();
    expect(mockedSortearPremio).toHaveBeenCalledTimes(1);
    expect(mockedTirarAlAguaPremio).not.toHaveBeenCalled();
  });

  it('con cantidadAlAgua configurado, descarta esa cantidad de resultados automáticamente antes del ganador real', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue({
      ...sorteoAzar,
      premios: [{ ...sorteoAzar.premios[0], cantidadAlAgua: 2 }],
    });
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);
    mockedSortearPremio
      .mockResolvedValueOnce({
        id: 'ganador-1',
        sorteoId: 'sorteo-1',
        premioId: 'premio-1',
        shipId: 'ship-1',
        fecha: '2026-01-01T00:00:00.000Z',
        estado: 'VALIDO',
      })
      .mockResolvedValueOnce({
        id: 'ganador-2',
        sorteoId: 'sorteo-1',
        premioId: 'premio-1',
        shipId: 'ship-1',
        fecha: '2026-01-01T00:00:00.000Z',
        estado: 'VALIDO',
      })
      .mockResolvedValueOnce({
        id: 'ganador-3',
        sorteoId: 'sorteo-1',
        premioId: 'premio-1',
        shipId: 'ship-2',
        fecha: '2026-01-01T00:00:00.000Z',
        estado: 'VALIDO',
      });
    mockedTirarAlAguaPremio.mockResolvedValue({
      id: 'ganador-1',
      sorteoId: 'sorteo-1',
      premioId: 'premio-1',
      shipId: 'ship-1',
      fecha: '2026-01-01T00:00:00.000Z',
      estado: 'ANULADO',
    });

    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));

    await waitFor(() => expect(mockedSortearPremio).toHaveBeenCalledTimes(1));
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    await waitFor(() => expect(mockedTirarAlAguaPremio).toHaveBeenCalledTimes(1));

    expect(
      screen.queryByText('🎉 ¡Tenemos ganador! 🎉'),
    ).not.toBeInTheDocument();

    await waitFor(() => expect(mockedSortearPremio).toHaveBeenCalledTimes(2));
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    await waitFor(() => expect(mockedTirarAlAguaPremio).toHaveBeenCalledTimes(2));

    await waitFor(() => expect(mockedSortearPremio).toHaveBeenCalledTimes(3));
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(await screen.findByText('🎉 ¡Tenemos ganador! 🎉')).toBeInTheDocument();
    expect(screen.getAllByText('chilenitaa')[0]).toBeInTheDocument();
    expect(mockedSortearPremio).toHaveBeenCalledTimes(3);
    expect(mockedTirarAlAguaPremio).toHaveBeenCalledTimes(2);
  });

  it('muestra un error si el sorteo falla (ej. todavía no llegó la fecha de inicio)', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue(sorteoAzar);
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);
    mockedSortearPremio.mockRejectedValue(
      new ApiError('Todavía no llegó la fecha de inicio del sorteo.', 400),
    );

    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));

    expect(
      await screen.findByText('Todavía no llegó la fecha de inicio del sorteo.'),
    ).toBeInTheDocument();
  });

  it('para RANKING muestra "Asignar premio" (sin ruleta) y celebra al instante', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue({ ...sorteoAzar, tipo: 'RANKING' });
    mockedFetchSorteoParticipantes.mockResolvedValue({
      tipo: 'RANKING',
      participantes: [
        { shipId: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027', valor: 5 },
      ],
    });
    mockedAsignarPorRankingPremio.mockResolvedValue({
      id: 'ganador-1',
      sorteoId: 'sorteo-1',
      premioId: 'premio-1',
      shipId: 'ship-1',
      fecha: '2026-01-01T00:00:00.000Z',
      estado: 'VALIDO',
    });

    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });
    renderPage();

    expect(
      await screen.findByRole('button', { name: 'Asignar premio' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Girar la ruleta' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Asignar premio' }));

    expect(await screen.findByText('🎉 ¡Tenemos ganador! 🎉')).toBeInTheDocument();
    expect(screen.getAllByText('chilenita')[0]).toBeInTheDocument();
  });

  it('permite "tirar al agua" un premio ya asignado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue({
      ...sorteoAzar,
      ganadores: [
        {
          id: 'ganador-1',
          premioId: 'premio-1',
          shipId: 'ship-2',
          fecha: '2026-01-01T00:00:00.000Z',
          estado: 'VALIDO',
          ship: { id: 'ship-2', nombre: 'chilenitaa', idCuenta: '3109' },
        },
      ],
    });
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);
    mockedTirarAlAguaPremio.mockResolvedValue({
      id: 'ganador-1',
      sorteoId: 'sorteo-1',
      premioId: 'premio-1',
      shipId: 'ship-2',
      fecha: '2026-01-01T00:00:00.000Z',
      estado: 'ANULADO',
    });

    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });
    renderPage();

    await user.click(
      await screen.findByRole('button', { name: 'Tirar al agua' }),
    );

    await waitFor(() => {
      expect(mockedTirarAlAguaPremio).toHaveBeenCalledWith('sorteo-1', 'premio-1');
    });
  });

  it('muestra un mensaje cuando todos los premios ya tienen ganador', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchSorteo.mockResolvedValue({
      ...sorteoAzar,
      ganadores: [
        {
          id: 'ganador-1',
          premioId: 'premio-1',
          shipId: 'ship-2',
          fecha: '2026-01-01T00:00:00.000Z',
          estado: 'VALIDO',
          ship: { id: 'ship-2', nombre: 'chilenitaa', idCuenta: '3109' },
        },
      ],
    });
    mockedFetchSorteoParticipantes.mockResolvedValue(participantesAzar);

    renderPage();

    expect(
      await screen.findByText('Todos los premios ya tienen ganador.'),
    ).toBeInTheDocument();
  });
});
