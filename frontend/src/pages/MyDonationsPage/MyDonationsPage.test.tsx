import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MyDonationsPage } from './MyDonationsPage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  attachDonationEvidence,
  fetchMyDonations,
} from '../../features/donations/api';
import type { MyDonationRow } from '../../types/donation';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/donations/api', () => ({
  fetchMyDonations: vi.fn(),
  attachDonationEvidence: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchMyDonations = vi.mocked(fetchMyDonations);
const mockedAttachDonationEvidence = vi.mocked(attachDonationEvidence);

const jugador: User = {
  id: 'user-jugador',
  email: 'jugador@example.com',
  nombre: 'Jugador',
  googleId: 'google-jugador',
  rol: 'JUGADOR',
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
      <MyDonationsPage />
    </QueryClientProvider>,
  );
}

describe('MyDonationsPage', () => {
  it('separa las donaciones en pendientes, aprobadas y rechazadas', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    const pendiente: MyDonationRow = {
      id: 'don-1',
      barco: 'chilenita',
      idCuenta: '3027',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Obligatoria de temporada',
      tipo: 'OBLIGATORIA',
      estado: 'PENDIENTE',
      evidenciaUrl: null,
      comentarioAdmin: null,
      motivoRechazo: null,
    };
    const aprobada: MyDonationRow = {
      ...pendiente,
      id: 'don-2',
      barco: 'chilenitaa',
      idCuenta: '3109',
      motivo: 'Ya pagada',
      estado: 'APROBADA',
      evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
    };
    mockedFetchMyDonations.mockResolvedValue([pendiente, aprobada]);

    renderPage();

    expect(await screen.findByText('Obligatoria de temporada')).toBeInTheDocument();
    expect(screen.getByText('Ya pagada')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Subir evidencia para Obligatoria de temporada'),
    ).toBeInTheDocument();
  });

  it('muestra la columna Barco para distinguir donaciones de distintas cuentas del mismo jugador', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    const donacionBarco1: MyDonationRow = {
      id: 'don-1',
      barco: 'chilenita',
      idCuenta: '3027',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Obligatoria de temporada',
      tipo: 'OBLIGATORIA',
      estado: 'APROBADA',
      evidenciaUrl: null,
      comentarioAdmin: null,
      motivoRechazo: null,
    };
    const donacionBarco2: MyDonationRow = {
      ...donacionBarco1,
      id: 'don-2',
      barco: 'chilenitaa',
      idCuenta: '3109',
    };
    mockedFetchMyDonations.mockResolvedValue([donacionBarco1, donacionBarco2]);

    renderPage();

    expect(await screen.findByText('chilenita (3027)')).toBeInTheDocument();
    expect(screen.getByText('chilenitaa (3109)')).toBeInTheDocument();
  });

  it('un jugador puede subir evidencia para una obligatoria pendiente sin evidencia', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    const pendienteSinEvidencia: MyDonationRow = {
      id: 'don-1',
      barco: 'chilenita',
      idCuenta: '3027',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Obligatoria de temporada',
      tipo: 'OBLIGATORIA',
      estado: 'PENDIENTE',
      evidenciaUrl: null,
      comentarioAdmin: null,
      motivoRechazo: null,
    };
    mockedFetchMyDonations.mockResolvedValue([pendienteSinEvidencia]);
    mockedAttachDonationEvidence.mockResolvedValue({
      id: 'don-1',
      shipId: 'ship-1',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Obligatoria de temporada',
      tipo: 'OBLIGATORIA',
      estado: 'PENDIENTE',
      evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/pago.jpg',
      comentarioAdmin: null,
      motivoRechazo: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const user = userEvent.setup();
    renderPage();

    const input = await screen.findByLabelText(
      'Subir evidencia para Obligatoria de temporada',
    );
    const file = new File(['contenido'], 'pago.jpg', { type: 'image/jpeg' });
    await user.upload(input, file);

    await waitFor(() => {
      expect(mockedAttachDonationEvidence).toHaveBeenCalledWith('don-1', file);
    });
  });
});
