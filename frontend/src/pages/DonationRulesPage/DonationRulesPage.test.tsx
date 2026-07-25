import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DonationRulesPage } from './DonationRulesPage';
import { fetchCurrentUser } from '../../features/users/api';
import { fetchDonationRules } from '../../features/donationRules/api';
import type { DonationRuleSummary } from '../../types/donationRule';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/donationRules/api', () => ({
  fetchDonationRules: vi.fn(),
  createDonationRule: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchDonationRules = vi.mocked(fetchDonationRules);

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
  it('muestra la tabla de reglas con el resumen de generadas/aprobadas/pendientes', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    const regla: DonationRuleSummary = {
      id: 'rule-1',
      monto: '100',
      moneda: 'ORO',
      motivo: 'Aporte obligatorio',
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      donacionesGeneradas: 3,
      donacionesAprobadas: 1,
      donacionesPendientes: 2,
    };
    mockedFetchDonationRules.mockResolvedValue([regla]);

    renderPage();

    expect(await screen.findByText('Aporte obligatorio')).toBeInTheDocument();
    expect(screen.getByText('Mayor o igual a 20')).toBeInTheDocument();
    expect(screen.getByText('100 ORO')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('muestra el mensaje vacío si todavía no hay reglas creadas', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchDonationRules.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText('Todavía no hay reglas de donación creadas.'),
    ).toBeInTheDocument();
  });
});
