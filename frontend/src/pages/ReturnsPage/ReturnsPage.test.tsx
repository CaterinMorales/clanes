import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReturnsPage } from './ReturnsPage';
import { fetchCurrentUser } from '../../features/users/api';
import { createReturn, fetchReturnsSummary } from '../../features/returns/api';
import type { ReturnSummaryRow } from '../../features/returns/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/returns/api', () => ({
  fetchReturnsSummary: vi.fn(),
  createReturn: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchReturnsSummary = vi.mocked(fetchReturnsSummary);
const mockedCreateReturn = vi.mocked(createReturn);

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

const fila: ReturnSummaryRow = {
  shipId: 'ship-1',
  userId: 'user-1',
  barco: 'El Halcón',
  donadoOro: '150000',
  donadoPerlas: '33',
  retornadoOro: '41',
  retornadoPerlas: '7',
  restanteOro: 52,
  restantePerlas: 26,
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ReturnsPage />
    </QueryClientProvider>,
  );
}

describe('ReturnsPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('un admin ve la tabla con las sumatorias de donado/retornado por jugador', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchReturnsSummary.mockResolvedValue([fila]);

    renderPage();

    expect(await screen.findByText('El Halcón')).toBeInTheDocument();
    expect(screen.getByText('150.000')).toBeInTheDocument();
    expect(screen.getByText('33')).toBeInTheDocument();
    expect(screen.getByText('41')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('52')).toBeInTheDocument();
    expect(screen.getByText('26')).toBeInTheDocument();
  });

  it('registrar un retorno en la fila dispara la mutación con shipId/monto/moneda correctos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchReturnsSummary.mockResolvedValue([fila]);
    mockedCreateReturn.mockResolvedValue({ id: 'retorno-1' });

    const user = userEvent.setup();
    renderPage();

    const montoInput = await screen.findByLabelText('Monto a retornar a El Halcón');
    await user.type(montoInput, '25');
    await user.selectOptions(
      screen.getByLabelText('Moneda a retornar a El Halcón'),
      'PERLAS',
    );
    await user.click(
      screen.getByRole('button', { name: 'Registrar retorno' }),
    );

    await waitFor(() => {
      expect(mockedCreateReturn).toHaveBeenCalled();
    });
    expect(mockedCreateReturn.mock.calls[0][0]).toEqual({
      shipId: 'ship-1',
      monto: 25,
      moneda: 'PERLAS',
    });
  });

  it('un jugador no ve la tabla de retornos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);

    renderPage();

    expect(
      await screen.findByText('Solo un administrador puede ver y registrar retornos.'),
    ).toBeInTheDocument();
    expect(mockedFetchReturnsSummary).not.toHaveBeenCalled();
  });
});
