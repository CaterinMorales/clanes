import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RoleRedirect } from './RoleRedirect';
import { fetchCurrentUser } from '../../features/users/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);

const baseUser: User = {
  id: 'user-1',
  email: 'jugador@example.com',
  nombre: 'Jugador',
  googleId: 'google-1',
  rol: 'JUGADOR',
  estado: 'APROBADO',
  onboardingVisto: true,
  rachaActual: 0,
  rachaMaxima: 0,
  ultimaFechaRacha: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderRoleRedirect() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/auth/callback']}>
        <Routes>
          <Route path="/auth/callback" element={<RoleRedirect />} />
          <Route path="/inicio" element={<div>INICIO</div>} />
          <Route path="/" element={<div>LOGIN</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RoleRedirect', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('con estado APROBADO navega a /inicio', async () => {
    mockedFetchCurrentUser.mockResolvedValue(baseUser);

    renderRoleRedirect();

    expect(await screen.findByText('INICIO')).toBeInTheDocument();
  });

  it('con estado PENDIENTE muestra el aviso de acceso pendiente, sin navegar a /inicio', async () => {
    mockedFetchCurrentUser.mockResolvedValue({
      ...baseUser,
      estado: 'PENDIENTE',
    });

    renderRoleRedirect();

    expect(
      await screen.findByText('Acceso pendiente de aprobación'),
    ).toBeInTheDocument();
    expect(screen.queryByText('INICIO')).not.toBeInTheDocument();
  });

  it('si falla la consulta del usuario, limpia el token y vuelve al login', async () => {
    mockedFetchCurrentUser.mockRejectedValue(new Error('401'));

    renderRoleRedirect();

    expect(await screen.findByText('LOGIN')).toBeInTheDocument();
  });
});
