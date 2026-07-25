import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlayersPage } from './PlayersPage';
import { fetchCurrentUser } from '../../features/users/api';
import { fetchPlayers, updateShip } from '../../features/players/api';
import type { PlayerRow } from '../../types/player';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/players/api', () => ({
  fetchPlayers: vi.fn(),
  updateShip: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchPlayers = vi.mocked(fetchPlayers);
const mockedUpdateShip = vi.mocked(updateShip);

const admin: User = {
  id: 'user-admin',
  email: 'admin@example.com',
  nombre: 'Admin',
  googleId: 'google-admin',
  rol: 'ADMIN',
  estado: 'APROBADO',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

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

const barco: PlayerRow = {
  id: 'ship-1',
  userId: 'user-1',
  idCuenta: 'cuenta-1',
  nombreBarco: 'El Halcón',
  nivelMapa: 10,
  fullCanones: false,
  fullMastiles: false,
  fullCubiertasOro: false,
  fullCubiertasPerlas: false,
};

function renderPage(queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})) {
  return render(
    <QueryClientProvider client={queryClient}>
      <PlayersPage />
    </QueryClientProvider>,
  );
}

describe('PlayersPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('un admin puede editar el nombre del barco y se dispara la actualización al perder el foco', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedUpdateShip.mockResolvedValue({ ...barco, nombreBarco: 'Nuevo nombre' });

    const user = userEvent.setup();
    renderPage();

    const input = await screen.findByDisplayValue('El Halcón');
    await user.clear(input);
    await user.type(input, 'Nuevo nombre');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateShip).toHaveBeenCalledWith('ship-1', {
        nombre: 'Nuevo nombre',
      });
    });
  });

  it('un jugador ve el nombre del barco de solo lectura, sin input editable', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchPlayers.mockResolvedValue([barco]);

    renderPage();

    expect(await screen.findByText('El Halcón')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('El Halcón')).not.toBeInTheDocument();
  });

  it('al editar un barco, invalida también las listas de pendientes/ganadores de diseños', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedUpdateShip.mockResolvedValue({ ...barco, nombreBarco: 'Nuevo nombre' });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const user = userEvent.setup();
    renderPage(queryClient);

    const input = await screen.findByDisplayValue('El Halcón');
    await user.clear(input);
    await user.type(input, 'Nuevo nombre');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateShip).toHaveBeenCalled();
    });

    const invalidatedKeys = invalidateSpy.mock.calls.map(
      (call) => call[0]?.queryKey,
    );
    expect(invalidatedKeys).toContainEqual(['players']);
    expect(invalidatedKeys).toContainEqual(['design-pending']);
    expect(invalidatedKeys).toContainEqual(['design-winners']);
  });

  it('un admin puede editar el ID de cuenta del barco y se dispara la actualización al perder el foco', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedUpdateShip.mockResolvedValue({ ...barco, idCuenta: '123456789' });

    const user = userEvent.setup();
    renderPage();

    const input = await screen.findByDisplayValue('cuenta-1');
    await user.clear(input);
    await user.type(input, '123456789');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateShip).toHaveBeenCalledWith('ship-1', {
        idCuenta: '123456789',
      });
    });
  });

  it('no envía el ID de cuenta si el nuevo valor no es numérico', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);

    const user = userEvent.setup();
    renderPage();

    const input = await screen.findByDisplayValue('cuenta-1');
    await user.clear(input);
    await user.type(input, 'no-numerico');
    await user.tab();

    expect(mockedUpdateShip).not.toHaveBeenCalled();
  });

  it('un jugador ve el ID de cuenta de solo lectura, sin input editable', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchPlayers.mockResolvedValue([barco]);

    renderPage();

    await screen.findByText('El Halcón');
    expect(screen.getByText('cuenta-1')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('cuenta-1')).not.toBeInTheDocument();
  });
});
