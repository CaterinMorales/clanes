import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DashboardPage } from './DashboardPage';
import { fetchDashboardResumen } from '../../features/dashboard/api';
import { fetchCurrentUser } from '../../features/users/api';
import type { DashboardResumen } from '../../types/dashboard';
import type { User } from '../../types/user';

vi.mock('../../features/dashboard/api', () => ({
  fetchDashboardResumen: vi.fn(),
}));
vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));

const mockedFetchDashboardResumen = vi.mocked(fetchDashboardResumen);
const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);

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
  ...admin,
  id: 'user-1',
  rol: 'JUGADOR',
};

const resumen: DashboardResumen = {
  totalesPorMoneda: [
    { moneda: 'ORO', total: 15000 },
    { moneda: 'PERLAS', total: 0 },
  ],
  rankingBarcos: {
    ORO: [
      { shipId: 'ship-1', nombreBarco: 'chilenitaa', idCuenta: '3109', total: 15000 },
    ],
    PERLAS: [],
  },
  actividadReciente: [
    {
      tipo: 'DONACION',
      id: 'donation-1',
      shipId: 'ship-1',
      nombreBarco: 'chilenitaa',
      idCuenta: '3109',
      monto: 8000,
      moneda: 'ORO',
      motivo: 'Guardo para cubiertas',
      tipoDonacion: 'OPCIONAL',
      fecha: '2026-07-23T23:16:18.686Z',
    },
  ],
};

function renderPage(queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})) {
  return render(
    <QueryClientProvider client={queryClient}>
      <DashboardPage />
    </QueryClientProvider>,
  );
}

describe('DashboardPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el título "Panel" en vez de "Dashboard"', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchDashboardResumen.mockResolvedValue(resumen);

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Panel' }),
    ).toBeInTheDocument();
  });

  it('muestra los totales por moneda', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchDashboardResumen.mockResolvedValue(resumen);

    renderPage();

    expect(await screen.findByText('Total donado — ORO')).toBeInTheDocument();
    expect(screen.getByText('15.000')).toBeInTheDocument();
    expect(screen.getByText('Total donado — PERLAS')).toBeInTheDocument();
  });

  it('muestra la actividad reciente', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchDashboardResumen.mockResolvedValue(resumen);

    renderPage();

    expect(await screen.findByText('Actividad reciente')).toBeInTheDocument();
    expect(screen.getByText('chilenitaa')).toBeInTheDocument();
    expect(screen.getByText('Guardo para cubiertas')).toBeInTheDocument();
  });

  it('un jugador no ve el ranking de aportantes', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchDashboardResumen.mockResolvedValue(resumen);

    renderPage();

    await screen.findByText('Actividad reciente');
    expect(
      screen.queryByText(/Ranking de aportantes/),
    ).not.toBeInTheDocument();
  });

  it('un admin ve dos rankings de aportantes separados por moneda', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchDashboardResumen.mockResolvedValue(resumen);

    renderPage();

    expect(
      await screen.findByText('Ranking de aportantes (ORO)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ranking de aportantes (PERLAS)'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('chilenitaa')[0]).toBeInTheDocument();
    expect(screen.getByText('Sin aportantes en este rango.')).toBeInTheDocument();
  });

  it('cambiar el rango de fechas dispara un nuevo fetch con los parámetros correctos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchDashboardResumen.mockResolvedValue(resumen);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Actividad reciente');

    const desdeInput = screen.getByLabelText('Desde');
    await user.type(desdeInput, '2026-01-01');
    const hastaInput = screen.getByLabelText('Hasta');
    await user.type(hastaInput, '2026-01-31');

    await waitFor(() => {
      expect(mockedFetchDashboardResumen).toHaveBeenLastCalledWith({
        desde: '2026-01-01',
        hasta: '2026-01-31',
      });
    });
  });
});
