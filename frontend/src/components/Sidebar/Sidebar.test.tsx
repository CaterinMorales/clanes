import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Sidebar } from './Sidebar';
import { fetchCurrentUser, fetchPendingUsers } from '../../features/users/api';
import { fetchNotifications } from '../../features/notifications/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
  fetchPendingUsers: vi.fn(),
}));
vi.mock('../../features/notifications/api', () => ({
  fetchNotifications: vi.fn(),
  markNotificationAsRead: vi.fn(),
  markAllNotificationsAsRead: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchPendingUsers = vi.mocked(fetchPendingUsers);
const mockedFetchNotifications = vi.mocked(fetchNotifications);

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

const jugador: User = { ...admin, id: 'user-jugador', rol: 'JUGADOR' };

function renderSidebar(initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <Sidebar />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Sidebar', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  // El Sidebar renderiza dos veces el mismo `navContent` (versión de
  // escritorio + la que vive dentro del drawer móvil de Radix, que queda
  // montada en el DOM aunque el diálogo esté cerrado) — comportamiento
  // preexistente del componente, no algo introducido por este badge.

  it('muestra el círculo con la cantidad de solicitudes pendientes para un admin', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([
      { id: 'ship-1' },
      { id: 'ship-2' },
    ] as never);

    renderSidebar();

    const links = await screen.findAllByRole('link', {
      name: 'Solicitudes pendientes 2',
    });
    expect(links.length).toBeGreaterThan(0);
  });

  it('no muestra el círculo si no hay solicitudes pendientes', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar();

    const links = await screen.findAllByRole('link', {
      name: 'Solicitudes pendientes',
    });
    expect(links.length).toBeGreaterThan(0);
  });

  it('un jugador no ve el ítem "Solicitudes pendientes" ni dispara el pedido', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchNotifications.mockResolvedValue([]);

    renderSidebar();

    const inicioLinks = await screen.findAllByRole('link', { name: 'Inicio' });
    expect(inicioLinks.length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('link', { name: /Solicitudes pendientes/ }),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(mockedFetchPendingUsers).not.toHaveBeenCalled();
    });
  });

  it('muestra el ítem "Panel" apuntando a /dashboard, no "Dashboard"', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar();

    const panelLinks = await screen.findAllByRole('link', { name: 'Panel' });
    expect(panelLinks.length).toBeGreaterThan(0);
    expect(panelLinks[0]).toHaveAttribute('href', '/dashboard');
    expect(
      screen.queryByRole('link', { name: 'Dashboard' }),
    ).not.toBeInTheDocument();
  });

  it('el grupo "Donaciones" empieza colapsado y se expande al hacer clic (admin)', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar();

    const toggles = await screen.findAllByRole('button', {
      name: /Donaciones/,
    });
    expect(toggles.length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('link', { name: 'Retornos' }),
    ).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(toggles[0]);

    const retornosLinks = await screen.findAllByRole('link', {
      name: 'Retornos',
    });
    expect(retornosLinks.length).toBeGreaterThan(0);
  });

  it('el grupo "Donaciones" se expande automáticamente al entrar directo a /retornos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar(['/retornos']);

    const retornosLinks = await screen.findAllByRole('link', {
      name: 'Retornos',
    });
    expect(retornosLinks.length).toBeGreaterThan(0);
  });

  it('un jugador no ve ningún grupo, solo el ítem "Donaciones" suelto', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchNotifications.mockResolvedValue([]);

    renderSidebar();

    const donacionesLinks = await screen.findAllByRole('link', {
      name: 'Donaciones',
    });
    expect(donacionesLinks.length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('button', { name: /Donaciones/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Retornos' }),
    ).not.toBeInTheDocument();
  });

  it('muestra la racha actual cuando es mayor a 0', async () => {
    mockedFetchCurrentUser.mockResolvedValue({ ...admin, rachaActual: 5 });
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar();

    const rachas = await screen.findAllByLabelText('Racha de ingreso diario');
    expect(rachas.length).toBeGreaterThan(0);
    expect(rachas[0]).toHaveTextContent('5 días seguidos');
  });

  it('usa singular cuando la racha es de 1 día', async () => {
    mockedFetchCurrentUser.mockResolvedValue({ ...admin, rachaActual: 1 });
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar();

    const rachas = await screen.findAllByLabelText('Racha de ingreso diario');
    expect(rachas[0]).toHaveTextContent('1 día seguido');
  });

  it('no muestra la racha si es 0', async () => {
    mockedFetchCurrentUser.mockResolvedValue({ ...admin, rachaActual: 0 });
    mockedFetchNotifications.mockResolvedValue([]);
    mockedFetchPendingUsers.mockResolvedValue([]);

    renderSidebar();

    await screen.findAllByRole('link', { name: 'Inicio' });
    expect(
      screen.queryByLabelText('Racha de ingreso diario'),
    ).not.toBeInTheDocument();
  });

  it('no muestra la racha si el usuario no está aprobado', async () => {
    mockedFetchCurrentUser.mockResolvedValue({
      ...admin,
      estado: 'PENDIENTE',
      rachaActual: 5,
    });
    mockedFetchNotifications.mockResolvedValue([]);

    renderSidebar();

    await screen.findAllByRole('link', { name: 'Inicio' });
    expect(
      screen.queryByLabelText('Racha de ingreso diario'),
    ).not.toBeInTheDocument();
  });
});
