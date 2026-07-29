import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RequestDonationForm } from './RequestDonationForm';
import { fetchMyShips } from '../../features/ships/api';
import { createDonationRequest } from '../../features/donations/api';
import type { MyShip } from '../../types/ship';

vi.mock('../../features/ships/api', () => ({
  fetchMyShips: vi.fn(),
}));
vi.mock('../../features/donations/api', () => ({
  createDonationRequest: vi.fn(),
}));

const mockedFetchMyShips = vi.mocked(fetchMyShips);
const mockedCreateDonationRequest = vi.mocked(createDonationRequest);

function barco(overrides: Partial<MyShip>): MyShip {
  return {
    id: 'ship-1',
    idCuenta: '1000',
    nombreBarco: 'Barco',
    nivelMapa: 1,
    fullCanones: false,
    fullMastiles: false,
    fullCubiertasOro: false,
    fullCubiertasPerlas: false,
    imagenUrl: null,
    ...overrides,
  };
}

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RequestDonationForm />
    </QueryClientProvider>,
  );
}

describe('RequestDonationForm', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('no muestra ningún selector de barco si el jugador tiene una sola cuenta', async () => {
    mockedFetchMyShips.mockResolvedValue([
      barco({ id: 'ship-1', nombreBarco: 'chilenita' }),
    ]);

    renderForm();

    await screen.findByLabelText('Monto');
    expect(screen.queryByLabelText('Barco')).not.toBeInTheDocument();
  });

  it('muestra un selector de barco si el jugador tiene más de una cuenta', async () => {
    mockedFetchMyShips.mockResolvedValue([
      barco({ id: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027' }),
      barco({ id: 'ship-2', nombreBarco: 'chilenitaa', idCuenta: '3109' }),
    ]);

    renderForm();

    expect(await screen.findByLabelText('Barco')).toBeInTheDocument();
    expect(screen.getByText('chilenita (3027)')).toBeInTheDocument();
    expect(screen.getByText('chilenitaa (3109)')).toBeInTheDocument();
  });

  it('envía el shipId elegido cuando el jugador tiene más de una cuenta', async () => {
    mockedFetchMyShips.mockResolvedValue([
      barco({ id: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027' }),
      barco({ id: 'ship-2', nombreBarco: 'chilenitaa', idCuenta: '3109' }),
    ]);
    mockedCreateDonationRequest.mockResolvedValue({
      id: 'donation-1',
      shipId: 'ship-2',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Aporte',
      tipo: 'OPCIONAL',
      estado: 'PENDIENTE',
      evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
      comentarioAdmin: null,
      motivoRechazo: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderForm();

    await screen.findByText('chilenitaa (3109)');
    await user.selectOptions(screen.getByLabelText('Barco'), 'ship-2');
    await user.type(screen.getByLabelText('Monto'), '50');
    await user.type(screen.getByLabelText('Motivo'), 'Aporte');
    const file = new File(['contenido'], 'evidencia.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('Evidencia (imagen)'), file);
    await user.click(screen.getByRole('button', { name: 'Notificar nueva donación' }));

    await waitFor(() => {
      expect(mockedCreateDonationRequest).toHaveBeenCalled();
    });
    expect(mockedCreateDonationRequest.mock.calls[0][0]).toEqual(
      expect.objectContaining({ shipId: 'ship-2' }),
    );
  });

  it('no envía shipId cuando el jugador tiene una sola cuenta (el backend lo infiere)', async () => {
    mockedFetchMyShips.mockResolvedValue([
      barco({ id: 'ship-1', nombreBarco: 'chilenita' }),
    ]);
    mockedCreateDonationRequest.mockResolvedValue({
      id: 'donation-1',
      shipId: 'ship-1',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Aporte',
      tipo: 'OPCIONAL',
      estado: 'PENDIENTE',
      evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
      comentarioAdmin: null,
      motivoRechazo: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderForm();

    await screen.findByLabelText('Monto');
    await user.type(screen.getByLabelText('Monto'), '50');
    await user.type(screen.getByLabelText('Motivo'), 'Aporte');
    const file = new File(['contenido'], 'evidencia.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('Evidencia (imagen)'), file);
    await user.click(screen.getByRole('button', { name: 'Notificar nueva donación' }));

    await waitFor(() => {
      expect(mockedCreateDonationRequest).toHaveBeenCalled();
    });
    expect(mockedCreateDonationRequest.mock.calls[0][0]).toEqual(
      expect.objectContaining({ shipId: undefined }),
    );
  });
});
