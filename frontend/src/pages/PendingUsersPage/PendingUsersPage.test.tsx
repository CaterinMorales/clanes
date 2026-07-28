import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PendingUsersPage } from './PendingUsersPage';
import {
  approveUser,
  fetchCurrentUser,
  fetchPendingUsers,
} from '../../features/users/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
  fetchPendingUsers: vi.fn(),
  approveUser: vi.fn(),
  rejectUser: vi.fn(),
}));

// El flujo de confirmación (Radix AlertDialog) no tiene precedente de test en
// este proyecto y agrega complejidad de portal/animación ajena a lo que se
// quiere probar acá: que approveMutation invalida las queries correctas.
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
const mockedFetchPendingUsers = vi.mocked(fetchPendingUsers);
const mockedApproveUser = vi.mocked(approveUser);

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

const pendiente: User = {
  id: 'user-nuevo',
  email: 'nuevo@example.com',
  nombre: 'Jugador Nuevo',
  googleId: 'google-nuevo',
  rol: 'JUGADOR',
  estado: 'PENDIENTE',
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
      <PendingUsersPage />
    </QueryClientProvider>,
  );
}

describe('PendingUsersPage', () => {
  it('al aprobar un jugador, invalida también el listado de jugadores y las listas de pendientes de diseños', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPendingUsers.mockResolvedValue([pendiente]);
    mockedApproveUser.mockResolvedValue({ ...pendiente, estado: 'APROBADO' });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    renderPage(queryClient);

    await screen.findByText('Jugador Nuevo');
    fireEvent.click(screen.getByRole('button', { name: 'Aprobar' }));

    await waitFor(() => {
      expect(mockedApproveUser).toHaveBeenCalled();
    });
    expect(mockedApproveUser.mock.calls[0][0]).toBe('user-nuevo');

    const invalidatedKeys = invalidateSpy.mock.calls.map(
      (call) => call[0]?.queryKey,
    );
    expect(invalidatedKeys).toContainEqual(['pending-users']);
    expect(invalidatedKeys).toContainEqual(['players']);
    expect(invalidatedKeys).toContainEqual(['design-pending']);
  });
});
