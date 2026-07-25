import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlayersPage } from './PlayersPage';
import {
  activateUser,
  deactivateUser,
  fetchCurrentUser,
} from '../../features/users/api';
import { fetchPlayers, updateShip } from '../../features/players/api';
import type { PlayerRow } from '../../types/player';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
  activateUser: vi.fn(),
  deactivateUser: vi.fn(),
}));
vi.mock('../../features/players/api', () => ({
  fetchPlayers: vi.fn(),
  updateShip: vi.fn(),
}));

// El flujo de confirmación (Radix AlertDialog) no tiene precedente estable de
// test en este proyecto (ver PendingUsersPage.test.tsx) — se mockea para
// probar solo la lógica de esta pantalla, no la mecánica de Radix.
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
const mockedFetchPlayers = vi.mocked(fetchPlayers);
const mockedUpdateShip = vi.mocked(updateShip);
const mockedActivateUser = vi.mocked(activateUser);
const mockedDeactivateUser = vi.mocked(deactivateUser);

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
  estadoUsuario: 'APROBADO',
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

  it('un admin puede desactivar la cuenta de un jugador APROBADO', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedDeactivateUser.mockResolvedValue({
      id: 'user-1',
      email: '',
      nombre: '',
      googleId: '',
      rol: 'JUGADOR',
      estado: 'DESACTIVADO',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByDisplayValue('El Halcón');
    await user.click(screen.getByRole('button', { name: 'Desactivar' }));

    await waitFor(() => {
      expect(mockedDeactivateUser).toHaveBeenCalledWith('user-1');
    });
  });

  it('un admin puede reactivar la cuenta de un jugador DESACTIVADO', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([
      { ...barco, estadoUsuario: 'DESACTIVADO' },
    ]);
    mockedActivateUser.mockResolvedValue({
      id: 'user-1',
      email: '',
      nombre: '',
      googleId: '',
      rol: 'JUGADOR',
      estado: 'APROBADO',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByDisplayValue('El Halcón');
    await user.click(screen.getByRole('button', { name: 'Reactivar' }));

    await waitFor(() => {
      expect(mockedActivateUser).toHaveBeenCalledWith('user-1');
    });
  });

  it('un jugador no ve ningún control de activar/desactivar cuentas', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchPlayers.mockResolvedValue([barco]);

    renderPage();

    await screen.findByText('El Halcón');
    expect(
      screen.queryByRole('button', { name: 'Desactivar' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reactivar' }),
    ).not.toBeInTheDocument();
  });

  it('editar un campo en una página distinta de la 1 no resetea la paginación a la página 1', async () => {
    const barcos: PlayerRow[] = Array.from({ length: 25 }, (_, index) => ({
      id: `ship-${index + 1}`,
      userId: `user-${index + 1}`,
      idCuenta: `${1000 + index}`,
      nombreBarco: `Barco ${index + 1}`,
      nivelMapa: 10,
      fullCanones: false,
      fullMastiles: false,
      fullCubiertasOro: false,
      fullCubiertasPerlas: false,
      estadoUsuario: 'APROBADO',
    }));
    const barcosActualizados = barcos.map((ship) =>
      ship.id === 'ship-21' ? { ...ship, nombreBarco: 'Barco renombrado' } : ship,
    );

    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValueOnce(barcos);
    mockedFetchPlayers.mockResolvedValue(barcosActualizados);
    mockedUpdateShip.mockResolvedValue({
      ...barcos[20],
      nombreBarco: 'Barco renombrado',
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByDisplayValue('Barco 1');
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument();

    const input = await screen.findByDisplayValue('Barco 21');
    await user.clear(input);
    await user.type(input, 'Barco renombrado');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateShip).toHaveBeenCalled();
    });

    expect(await screen.findByDisplayValue('Barco renombrado')).toBeInTheDocument();
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
  });
});
