import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminDonationForm } from './AdminDonationForm';
import { fetchPlayers } from '../../features/players/api';
import { createDonation } from '../../features/donations/api';
import type { PlayerRow } from '../../types/player';

vi.mock('../../features/players/api', () => ({
  fetchPlayers: vi.fn(),
}));
vi.mock('../../features/donations/api', () => ({
  createDonation: vi.fn(),
}));

const mockedFetchPlayers = vi.mocked(fetchPlayers);
const mockedCreateDonation = vi.mocked(createDonation);

function barco(overrides: Partial<PlayerRow>): PlayerRow {
  return {
    id: 'ship-1',
    userId: 'user-1',
    idCuenta: '1000',
    nombreBarco: 'Barco',
    nivelMapa: 1,
    fullCanones: false,
    fullMastiles: false,
    fullCubiertasOro: false,
    fullCubiertasPerlas: false,
    imagenUrl: null,
    estadoUsuario: 'APROBADO',
    rolUsuario: 'JUGADOR',
    ...overrides,
  };
}

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminDonationForm />
    </QueryClientProvider>,
  );
}

describe('AdminDonationForm', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('lista todos los barcos del jugador, no solo el último registrado', async () => {
    mockedFetchPlayers.mockResolvedValue([
      barco({
        id: 'ship-1',
        userId: 'user-1',
        idCuenta: '3027',
        nombreBarco: 'chilenita',
      }),
      barco({
        id: 'ship-2',
        userId: 'user-1',
        idCuenta: '3109',
        nombreBarco: 'chilenitaa',
      }),
    ]);

    renderForm();

    expect(await screen.findByText('chilenita (3027)')).toBeInTheDocument();
    expect(screen.getByText('chilenitaa (3109)')).toBeInTheDocument();
  });

  it('envía el shipId elegido, no el userId del jugador', async () => {
    mockedFetchPlayers.mockResolvedValue([
      barco({
        id: 'ship-2',
        userId: 'user-1',
        idCuenta: '3109',
        nombreBarco: 'chilenitaa',
      }),
    ]);
    mockedCreateDonation.mockResolvedValue({
      id: 'donation-1',
      shipId: 'ship-2',
      monto: '100',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Aporte',
      tipo: 'OPCIONAL',
      estado: 'APROBADA',
      evidenciaUrl: null,
      comentarioAdmin: null,
      motivoRechazo: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderForm();

    await screen.findByText('chilenitaa (3109)');
    await user.selectOptions(screen.getByLabelText('Barco'), 'ship-2');
    await user.type(screen.getByLabelText('Monto'), '150000');
    await user.type(screen.getByLabelText('Motivo'), 'Aporte');
    await user.click(screen.getByRole('button', { name: 'Registrar donación' }));

    await waitFor(() => {
      expect(mockedCreateDonation).toHaveBeenCalled();
    });
    expect(mockedCreateDonation.mock.calls[0][0]).toEqual(
      expect.objectContaining({ shipId: 'ship-2', monto: 150000 }),
    );
  });

  it('el campo Monto muestra el separador de miles mientras se escribe', async () => {
    mockedFetchPlayers.mockResolvedValue([]);
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Monto'), '150000');

    expect(screen.getByLabelText('Monto')).toHaveValue('150.000');
  });
});
