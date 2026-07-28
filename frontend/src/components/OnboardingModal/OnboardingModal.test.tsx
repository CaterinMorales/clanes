import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OnboardingModal } from './OnboardingModal';
import { fetchCurrentUser, markOnboardingVisto } from '../../features/users/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
  markOnboardingVisto: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedMarkOnboardingVisto = vi.mocked(markOnboardingVisto);

function buildUser(overrides: Partial<User>): User {
  return {
    id: 'user-1',
    email: 'jugador@example.com',
    nombre: 'Jugador',
    googleId: 'google-1',
    rol: 'JUGADOR',
    estado: 'APROBADO',
    onboardingVisto: false,
    rachaActual: 0,
    rachaMaxima: 0,
    ultimaFechaRacha: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function renderModal() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/inicio']}>
        <Routes>
          <Route path="/inicio" element={<OnboardingModal />} />
          <Route path="/barcos" element={<p>Página de barcos</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('OnboardingModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('se muestra para un jugador aprobado que todavía no vio el onboarding', async () => {
    mockedFetchCurrentUser.mockResolvedValue(
      buildUser({ onboardingVisto: false }),
    );

    renderModal();

    expect(await screen.findByText('¡Bienvenido al clan!')).toBeInTheDocument();
  });

  it('no se muestra si el usuario ya vio el onboarding', async () => {
    mockedFetchCurrentUser.mockResolvedValue(
      buildUser({ onboardingVisto: true }),
    );

    renderModal();

    await waitFor(() => expect(mockedFetchCurrentUser).toHaveBeenCalled());
    expect(screen.queryByText('¡Bienvenido al clan!')).not.toBeInTheDocument();
  });

  it('no se muestra si el usuario todavía no está aprobado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(
      buildUser({ estado: 'PENDIENTE', onboardingVisto: false }),
    );

    renderModal();

    await waitFor(() => expect(mockedFetchCurrentUser).toHaveBeenCalled());
    expect(screen.queryByText('¡Bienvenido al clan!')).not.toBeInTheDocument();
  });

  it('"Siguiente" avanza al próximo paso', async () => {
    mockedFetchCurrentUser.mockResolvedValue(
      buildUser({ onboardingVisto: false }),
    );
    const user = userEvent.setup();

    renderModal();

    await screen.findByText('¡Bienvenido al clan!');
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByText('Inicio')).toBeInTheDocument();
  });

  it('"Omitir" marca el onboarding como visto sin navegar', async () => {
    mockedMarkOnboardingVisto.mockResolvedValue(
      buildUser({ onboardingVisto: true }),
    );
    mockedFetchCurrentUser.mockResolvedValue(
      buildUser({ onboardingVisto: false }),
    );
    const user = userEvent.setup();

    renderModal();

    await screen.findByText('¡Bienvenido al clan!');
    await user.click(screen.getByRole('button', { name: 'Omitir' }));

    await waitFor(() => {
      expect(mockedMarkOnboardingVisto).toHaveBeenCalled();
    });
    expect(screen.queryByText('Página de barcos')).not.toBeInTheDocument();
  });

  it('el botón final del recorrido marca el onboarding y navega a /barcos', async () => {
    mockedMarkOnboardingVisto.mockResolvedValue(
      buildUser({ onboardingVisto: true }),
    );
    mockedFetchCurrentUser.mockResolvedValue(
      buildUser({ onboardingVisto: false }),
    );
    const user = userEvent.setup();

    renderModal();

    await screen.findByText('¡Bienvenido al clan!');
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(
      screen.getByRole('button', { name: 'Declarar mis barcos' }),
    );

    await waitFor(() => {
      expect(mockedMarkOnboardingVisto).toHaveBeenCalled();
    });
    expect(await screen.findByText('Página de barcos')).toBeInTheDocument();
  });
});
