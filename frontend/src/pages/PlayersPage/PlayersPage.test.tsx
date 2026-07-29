import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlayersPage } from './PlayersPage';
import {
  activateUser,
  deactivateUser,
  fetchCurrentUser,
  updateUserRole,
} from '../../features/users/api';
import { fetchPlayers, updateShip } from '../../features/players/api';
import type { PlayerRow } from '../../types/player';
import type { User } from '../../types/user';
import { ApiError } from '../../lib/api';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
  activateUser: vi.fn(),
  deactivateUser: vi.fn(),
  updateUserRole: vi.fn(),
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
const mockedUpdateUserRole = vi.mocked(updateUserRole);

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

const jugador: User = {
  id: 'user-jugador',
  email: 'jugador@example.com',
  nombre: 'Jugador',
  googleId: 'google-jugador',
  rol: 'JUGADOR',
  estado: 'APROBADO',
  onboardingVisto: true,
  rachaActual: 0,
  rachaMaxima: 0,
  ultimaFechaRacha: null,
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
  imagenUrl: null,
  estadoUsuario: 'APROBADO',
  rolUsuario: 'JUGADOR',
};

const superAdmin: User = {
  id: 'user-super-admin',
  email: 'super@example.com',
  nombre: 'Super Admin',
  googleId: 'google-super-admin',
  rol: 'SUPER_ADMIN',
  estado: 'APROBADO',
  onboardingVisto: true,
  rachaActual: 0,
  rachaMaxima: 0,
  ultimaFechaRacha: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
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
      onboardingVisto: true,
      rachaActual: 0,
      rachaMaxima: 0,
      ultimaFechaRacha: null,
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
      onboardingVisto: true,
      rachaActual: 0,
      rachaMaxima: 0,
      ultimaFechaRacha: null,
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
      imagenUrl: null,
      estadoUsuario: 'APROBADO',
      rolUsuario: 'JUGADOR',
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

  it('un super admin ve el selector de rol y puede cambiarlo', async () => {
    mockedFetchCurrentUser.mockResolvedValue(superAdmin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedUpdateUserRole.mockResolvedValue({
      ...jugador,
      id: 'user-1',
      rol: 'ADMIN',
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByDisplayValue('El Halcón');
    const select = screen.getByDisplayValue('Jugador');
    await user.selectOptions(select, 'Admin');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => {
      expect(mockedUpdateUserRole).toHaveBeenCalledWith('user-1', 'ADMIN');
    });
  });

  it('un admin normal (no super admin) no ve el selector de rol', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);

    renderPage();

    await screen.findByDisplayValue('El Halcón');
    expect(screen.queryByDisplayValue('Jugador')).not.toBeInTheDocument();
  });

  it('degradar al último super admin muestra el error del backend en un Alert', async () => {
    mockedFetchCurrentUser.mockResolvedValue(superAdmin);
    mockedFetchPlayers.mockResolvedValue([
      { ...barco, userId: 'user-super-admin', rolUsuario: 'SUPER_ADMIN' },
    ]);
    mockedUpdateUserRole.mockRejectedValue(
      new ApiError('Debe existir al menos un super administrador.', 400),
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByDisplayValue('El Halcón');
    const select = screen.getByDisplayValue('Super Admin');
    await user.selectOptions(select, 'Admin');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(
      await screen.findByText('Debe existir al menos un super administrador.'),
    ).toBeInTheDocument();
  });

  it('muestra la miniatura de la imagen cuando el barco tiene imagenUrl', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchPlayers.mockResolvedValue([
      {
        ...barco,
        imagenUrl: 'https://res.cloudinary.com/demo/image/upload/barco.jpg',
      },
    ]);

    renderPage();

    const imagen = await screen.findByAltText('Imagen de El Halcón');
    expect(imagen).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/barco.jpg',
    );
  });

  it('muestra un placeholder cuando el barco no tiene imagenUrl', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchPlayers.mockResolvedValue([barco]);

    renderPage();

    await screen.findByText('El Halcón');
    expect(screen.queryByAltText('Imagen de El Halcón')).not.toBeInTheDocument();
  });
});
