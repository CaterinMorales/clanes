import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MyDonationsPage } from './MyDonationsPage';
import { fetchCurrentUser } from '../../features/users/api';
import { fetchMyDonations } from '../../features/donations/api';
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
  it('separa las donaciones en pendientes (con evidencia), aprobadas y rechazadas', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    const pendienteConEvidencia: MyDonationRow = {
      id: 'don-1',
      barco: 'chilenita',
      idCuenta: '3027',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Obligatoria de temporada',
      tipo: 'OBLIGATORIA',
      estado: 'PENDIENTE',
      evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/pago.jpg',
      comentarioAdmin: null,
      motivoRechazo: null,
    };
    const aprobada: MyDonationRow = {
      ...pendienteConEvidencia,
      id: 'don-2',
      barco: 'chilenitaa',
      idCuenta: '3109',
      motivo: 'Ya pagada',
      estado: 'APROBADA',
    };
    mockedFetchMyDonations.mockResolvedValue([pendienteConEvidencia, aprobada]);

    renderPage();

    expect(await screen.findByText('Obligatoria de temporada')).toBeInTheDocument();
    expect(screen.getByText('Ya pagada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver evidencia' })).toBeInTheDocument();
  });

  it('muestra el monto con separador de miles', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    const aprobada: MyDonationRow = {
      id: 'don-1',
      barco: 'chilenita',
      idCuenta: '3027',
      monto: '150000',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Donación de temporada',
      tipo: 'OPCIONAL',
      estado: 'APROBADA',
      evidenciaUrl: null,
      comentarioAdmin: null,
      motivoRechazo: null,
    };
    mockedFetchMyDonations.mockResolvedValue([aprobada]);

    renderPage();

    expect(await screen.findByText('150.000')).toBeInTheDocument();
  });

  it('una donación PENDIENTE sin evidencia no aparece en ninguna sección del historial', async () => {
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

    renderPage();

    expect(
      await screen.findByText('No tenés donaciones pendientes con evidencia cargada.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Obligatoria de temporada')).not.toBeInTheDocument();
  });

  it('una donación PENDIENTE con evidencia sí aparece en "Pendientes", con el link para verla', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    const pendienteConEvidencia: MyDonationRow = {
      id: 'don-1',
      barco: 'chilenita',
      idCuenta: '3027',
      monto: '50',
      moneda: 'ORO',
      fecha: '2026-01-01T00:00:00.000Z',
      motivo: 'Obligatoria de temporada',
      tipo: 'OBLIGATORIA',
      estado: 'PENDIENTE',
      evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/pago.jpg',
      comentarioAdmin: null,
      motivoRechazo: null,
    };
    mockedFetchMyDonations.mockResolvedValue([pendienteConEvidencia]);

    renderPage();

    expect(await screen.findByText('Obligatoria de temporada')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Ver evidencia' });
    expect(link).toHaveAttribute(
      'href',
      'https://res.cloudinary.com/demo/image/upload/pago.jpg',
    );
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
});
