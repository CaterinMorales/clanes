import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DonationsList } from './DonationsList';
import { fetchDonations } from '../../features/donations/api';
import type { DonationRow } from '../../types/donation';

vi.mock('../../features/donations/api', () => ({
  fetchDonations: vi.fn(),
  approveDonation: vi.fn(),
  rejectDonation: vi.fn(),
}));

const mockedFetchDonations = vi.mocked(fetchDonations);

function donacion(overrides: Partial<DonationRow>): DonationRow {
  return {
    id: 'don-1',
    barco: 'chilenita',
    monto: '150000',
    moneda: 'ORO',
    fecha: '2026-01-01T00:00:00.000Z',
    motivo: 'Donación de temporada',
    tipo: 'OPCIONAL',
    estado: 'APROBADA',
    evidenciaUrl: null,
    ...overrides,
  };
}

function renderComponent() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <DonationsList />
    </QueryClientProvider>,
  );
}

describe('DonationsList', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el monto con separador de miles', async () => {
    mockedFetchDonations.mockResolvedValue([donacion({})]);

    renderComponent();

    expect(await screen.findByText('150.000')).toBeInTheDocument();
  });
});
