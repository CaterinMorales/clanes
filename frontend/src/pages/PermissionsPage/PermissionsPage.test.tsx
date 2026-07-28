import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PermissionsPage } from './PermissionsPage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  fetchPermissions,
  setRolePermission,
} from '../../features/permissions/api';
import type { Permission } from '../../features/permissions/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/permissions/api', () => ({
  fetchPermissions: vi.fn(),
  setRolePermission: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchPermissions = vi.mocked(fetchPermissions);
const mockedSetRolePermission = vi.mocked(setRolePermission);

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

const permiso: Permission = {
  id: 'perm-1',
  clave: 'donaciones.aprobar',
  etiqueta: 'Aprobar donación',
  descripcion: 'PATCH /donations/:id/approve',
  roles: ['ADMIN'],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <PermissionsPage />
    </QueryClientProvider>,
  );
}

describe('PermissionsPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el catálogo de permisos con los roles habilitados', async () => {
    mockedFetchCurrentUser.mockResolvedValue(superAdmin);
    mockedFetchPermissions.mockResolvedValue([permiso]);

    renderPage();

    expect(await screen.findByText('Aprobar donación')).toBeInTheDocument();
    expect(screen.getByText('PATCH /donations/:id/approve')).toBeInTheDocument();
  });

  it('togglear un checkbox llama a setRolePermission con el rol y el estado esperado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(superAdmin);
    mockedFetchPermissions.mockResolvedValue([permiso]);
    mockedSetRolePermission.mockResolvedValue({
      ...permiso,
      roles: [],
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Aprobar donación');
    const checkboxes = screen.getAllByRole('checkbox');
    // Primer checkbox corresponde a la columna ADMIN (habilitado hoy).
    await user.click(checkboxes[0]);

    await waitFor(() => {
      expect(mockedSetRolePermission).toHaveBeenCalledWith(
        'perm-1',
        'ADMIN',
        false,
      );
    });
  });

  it('un admin normal (no super admin) no puede ver la pantalla de permisos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPermissions.mockResolvedValue([permiso]);

    renderPage();

    expect(
      await screen.findByText('Esta pantalla es exclusiva de super administradores.'),
    ).toBeInTheDocument();
    expect(mockedFetchPermissions).not.toHaveBeenCalled();
  });
});
