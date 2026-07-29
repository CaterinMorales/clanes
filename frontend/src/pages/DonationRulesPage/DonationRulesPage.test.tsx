import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DonationRulesPage } from './DonationRulesPage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  aplicarDonationRule,
  fetchDonationRules,
} from '../../features/donationRules/api';
import { fetchPlayers } from '../../features/players/api';
import type { DonationRuleSummary } from '../../types/donationRule';
import type { PlayerRow } from '../../types/player';
import type { User } from '../../types/user';
import { ApiError } from '../../lib/api';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/donationRules/api', () => ({
  fetchDonationRules: vi.fn(),
  createDonationRule: vi.fn(),
  aplicarDonationRule: vi.fn(),
}));
vi.mock('../../features/players/api', () => ({
  fetchPlayers: vi.fn(),
}));

// Mismo patrón que el resto del proyecto: se mockea el ConfirmDialog para
// probar la lógica de esta pantalla, no la mecánica de Radix.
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
const mockedFetchDonationRules = vi.mocked(fetchDonationRules);
const mockedAplicarDonationRule = vi.mocked(aplicarDonationRule);
const mockedFetchPlayers = vi.mocked(fetchPlayers);

const barco: PlayerRow = {
  id: 'ship-1',
  userId: 'user-1',
  idCuenta: '3027',
  nombreBarco: 'chilenita',
  nivelMapa: 10,
  fullCanones: false,
  fullMastiles: false,
  fullCubiertasOro: false,
  fullCubiertasPerlas: false,
  imagenUrl: null,
  estadoUsuario: 'APROBADO',
  rolUsuario: 'JUGADOR',
};

const barco2: PlayerRow = {
  ...barco,
  id: 'ship-2',
  idCuenta: '3109',
  nombreBarco: 'chilenitaa',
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

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <DonationRulesPage />
    </QueryClientProvider>,
  );
}

describe('DonationRulesPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('muestra la tabla de reglas con el resumen de generadas/aprobadas/pendientes', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    const regla: DonationRuleSummary = {
      id: 'rule-1',
      monto: '150000',
      moneda: 'ORO',
      motivo: 'Aporte obligatorio',
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      donacionesGeneradas: 3,
      donacionesAprobadas: 1,
      donacionesPendientes: 2,
      shipIdsAplicados: [],
    };
    mockedFetchDonationRules.mockResolvedValue([regla]);

    renderPage();

    expect(await screen.findByText('Aporte obligatorio')).toBeInTheDocument();
    expect(screen.getByText('Mayor o igual a 20')).toBeInTheDocument();
    expect(screen.getByText('150.000 ORO')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('muestra el mensaje vacío si todavía no hay reglas creadas', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchDonationRules.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText('Todavía no hay reglas de donación creadas.'),
    ).toBeInTheDocument();
  });

  describe('asociar regla a un barco', () => {
    const regla: DonationRuleSummary = {
      id: 'rule-1',
      monto: '100',
      moneda: 'ORO',
      motivo: 'Aporte obligatorio',
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      donacionesGeneradas: 0,
      donacionesAprobadas: 0,
      donacionesPendientes: 0,
      shipIdsAplicados: [],
    };

    it('llama al endpoint con el shipId elegido al confirmar', async () => {
      mockedFetchCurrentUser.mockResolvedValue(admin);
      mockedFetchPlayers.mockResolvedValue([barco]);
      mockedFetchDonationRules.mockResolvedValue([regla]);
      mockedAplicarDonationRule.mockResolvedValue({ id: 'donation-1' });

      const user = userEvent.setup();
      renderPage();

      await screen.findByText('Aporte obligatorio');
      await user.selectOptions(screen.getByLabelText('Elegir barco para asociar la regla'), 'ship-1');
      await user.click(screen.getByRole('button', { name: 'Asociar' }));

      await waitFor(() => {
        expect(mockedAplicarDonationRule).toHaveBeenCalledWith(
          'rule-1',
          'ship-1',
        );
      });
    });

    it('muestra el error del backend si el barco ya tiene la regla aplicada o no califica', async () => {
      mockedFetchCurrentUser.mockResolvedValue(admin);
      mockedFetchPlayers.mockResolvedValue([barco]);
      mockedFetchDonationRules.mockResolvedValue([regla]);
      mockedAplicarDonationRule.mockRejectedValue(
        new ApiError(
          'Este barco ya tiene una donación generada por esta regla.',
          400,
        ),
      );

      const user = userEvent.setup();
      renderPage();

      await screen.findByText('Aporte obligatorio');
      await user.selectOptions(screen.getByLabelText('Elegir barco para asociar la regla'), 'ship-1');
      await user.click(screen.getByRole('button', { name: 'Asociar' }));

      expect(
        await screen.findByText(
          'Este barco ya tiene una donación generada por esta regla.',
        ),
      ).toBeInTheDocument();
    });

    it('no lista un barco que ya tiene la donación de esta regla generada', async () => {
      mockedFetchCurrentUser.mockResolvedValue(admin);
      mockedFetchPlayers.mockResolvedValue([barco, barco2]);
      mockedFetchDonationRules.mockResolvedValue([
        { ...regla, shipIdsAplicados: ['ship-1'] },
      ]);

      renderPage();

      await screen.findByText('Aporte obligatorio');
      const select = screen.getByLabelText('Elegir barco para asociar la regla');
      expect(screen.queryByText('chilenita (3027)')).not.toBeInTheDocument();
      expect(select).toHaveTextContent('chilenitaa (3109)');
    });

    it('muestra un mensaje en vez del selector si todos los barcos ya tienen la regla aplicada', async () => {
      mockedFetchCurrentUser.mockResolvedValue(admin);
      mockedFetchPlayers.mockResolvedValue([barco]);
      mockedFetchDonationRules.mockResolvedValue([
        { ...regla, shipIdsAplicados: ['ship-1'] },
      ]);

      renderPage();

      expect(
        await screen.findByText('Todos los barcos ya tienen esta donación generada.'),
      ).toBeInTheDocument();
      expect(
        screen.queryByLabelText('Elegir barco para asociar la regla'),
      ).not.toBeInTheDocument();
    });
  });
});
