import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MyPendingDonations } from './MyPendingDonations';
import {
  attachDonationEvidence,
  fetchMyDonations,
} from '../../features/donations/api';
import type { MyDonationRow } from '../../types/donation';

vi.mock('../../features/donations/api', () => ({
  fetchMyDonations: vi.fn(),
  attachDonationEvidence: vi.fn(),
}));

const mockedFetchMyDonations = vi.mocked(fetchMyDonations);
const mockedAttachDonationEvidence = vi.mocked(attachDonationEvidence);

function donacion(overrides: Partial<MyDonationRow>): MyDonationRow {
  return {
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
    ...overrides,
  };
}

function renderComponent() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MyPendingDonations />
    </QueryClientProvider>,
  );
}

describe('MyPendingDonations', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('muestra las donaciones pendientes sin evidencia, con el control para subirla', async () => {
    mockedFetchMyDonations.mockResolvedValue([donacion({})]);

    renderComponent();

    expect(await screen.findByText('Obligatoria de temporada')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Subir evidencia para Obligatoria de temporada'),
    ).toBeInTheDocument();
  });

  it('muestra el monto con separador de miles', async () => {
    mockedFetchMyDonations.mockResolvedValue([donacion({ monto: '150000' })]);

    renderComponent();

    expect(await screen.findByText('150.000')).toBeInTheDocument();
  });

  it('no muestra una donación PENDIENTE que ya tiene evidencia cargada (eso vive en el historial)', async () => {
    mockedFetchMyDonations.mockResolvedValue([
      donacion({
        evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
      }),
    ]);

    renderComponent();

    expect(
      await screen.findByText('No tenés donaciones pendientes de tu parte.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Obligatoria de temporada')).not.toBeInTheDocument();
  });

  it('no muestra una donación ya APROBADA o RECHAZADA', async () => {
    mockedFetchMyDonations.mockResolvedValue([
      donacion({ estado: 'APROBADA' }),
    ]);

    renderComponent();

    expect(
      await screen.findByText('No tenés donaciones pendientes de tu parte.'),
    ).toBeInTheDocument();
  });

  it('subir un archivo llama a attachDonationEvidence con el id correcto', async () => {
    mockedFetchMyDonations.mockResolvedValue([donacion({})]);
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
    renderComponent();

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
