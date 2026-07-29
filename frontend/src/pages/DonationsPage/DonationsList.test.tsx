import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DonationsList } from './DonationsList';
import {
  fetchDonations,
  updateDonation,
} from '../../features/donations/api';
import { fetchPlayers } from '../../features/players/api';
import type { DonationRow } from '../../types/donation';
import type { PlayerRow } from '../../types/player';
import { ApiError } from '../../lib/api';

vi.mock('../../features/donations/api', () => ({
  fetchDonations: vi.fn(),
  approveDonation: vi.fn(),
  rejectDonation: vi.fn(),
  updateDonation: vi.fn(),
}));
vi.mock('../../features/players/api', () => ({
  fetchPlayers: vi.fn(),
}));

const mockedFetchDonations = vi.mocked(fetchDonations);
const mockedUpdateDonation = vi.mocked(updateDonation);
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

function donacion(overrides: Partial<DonationRow>): DonationRow {
  return {
    id: 'don-1',
    shipId: 'ship-1',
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

  it('el botón "Editar" solo aparece en donaciones PENDIENTE', async () => {
    mockedFetchDonations.mockResolvedValue([
      donacion({ id: 'don-1', estado: 'PENDIENTE' }),
      donacion({ id: 'don-2', estado: 'APROBADA', barco: 'chilenitaa' }),
    ]);

    renderComponent();

    await screen.findByText('chilenitaa');
    expect(screen.getAllByRole('button', { name: 'Editar' })).toHaveLength(1);
  });

  it('enviar el formulario de edición llama a updateDonation con el id y los campos correctos', async () => {
    mockedFetchDonations.mockResolvedValue([
      donacion({ estado: 'PENDIENTE' }),
    ]);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedUpdateDonation.mockResolvedValue({
      id: 'don-1',
      shipId: 'ship-1',
      monto: '200000',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Motivo corregido',
      tipo: 'OPCIONAL',
      estado: 'PENDIENTE',
      evidenciaUrl: null,
      comentarioAdmin: null,
      motivoRechazo: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderComponent();

    await user.click(await screen.findByRole('button', { name: 'Editar' }));
    await screen.findByText('Editar donación');

    const motivoInput = screen.getByLabelText('Motivo');
    await user.clear(motivoInput);
    await user.type(motivoInput, 'Motivo corregido');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateDonation).toHaveBeenCalledWith('don-1', {
        shipId: 'ship-1',
        monto: 150000,
        moneda: 'ORO',
        motivo: 'Motivo corregido',
      });
    });
  });

  it('muestra el error del backend en un Alert si falla la edición', async () => {
    mockedFetchDonations.mockResolvedValue([
      donacion({ estado: 'PENDIENTE' }),
    ]);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedUpdateDonation.mockRejectedValue(
      new ApiError('Solo se pueden editar donaciones pendientes.', 400),
    );

    const user = userEvent.setup();
    renderComponent();

    await user.click(await screen.findByRole('button', { name: 'Editar' }));
    await screen.findByText('Editar donación');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await screen.findByText('Solo se pueden editar donaciones pendientes.'),
    ).toBeInTheDocument();
  });
});
