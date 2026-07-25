import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeclareShipsPage } from './DeclareShipsPage';
import { createShips, fetchMyShips } from '../../features/ships/api';
import type { MyShip } from '../../types/ship';

vi.mock('../../features/ships/api', () => ({
  createShips: vi.fn(),
  fetchMyShips: vi.fn(),
}));

const mockedFetchMyShips = vi.mocked(fetchMyShips);
const mockedCreateShips = vi.mocked(createShips);

function renderPage(queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})) {
  return render(
    <QueryClientProvider client={queryClient}>
      <DeclareShipsPage />
    </QueryClientProvider>,
  );
}

describe('DeclareShipsPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('tras declarar un barco con éxito, el listado de "Mis barcos" sigue visible (no se reemplaza por completo)', async () => {
    const barcoExistente: MyShip = {
      id: 'ship-1',
      idCuenta: '1001',
      nombreBarco: 'Barco Existente',
      nivelMapa: 5,
      fullCanones: false,
      fullMastiles: false,
      fullCubiertasOro: false,
      fullCubiertasPerlas: false,
    };
    const barcoNuevo: MyShip = {
      id: 'ship-2',
      idCuenta: '1002',
      nombreBarco: 'Barco Nuevo',
      nivelMapa: 0,
      fullCanones: false,
      fullMastiles: false,
      fullCubiertasOro: false,
      fullCubiertasPerlas: false,
    };

    mockedFetchMyShips.mockResolvedValueOnce([barcoExistente]);
    mockedFetchMyShips.mockResolvedValueOnce([barcoExistente, barcoNuevo]);
    mockedCreateShips.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Barco Existente')).toBeInTheDocument();

    await user.type(screen.getByLabelText('ID de cuenta'), '1002');
    await user.type(screen.getByLabelText('Nombre del barco'), 'Barco Nuevo');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => {
      expect(
        screen.getByText(/Registramos tu\(s\) barco\(s\)/),
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Barco Existente')).toBeInTheDocument();
    expect(await screen.findByText('Barco Nuevo')).toBeInTheDocument();
  });

  it('al declarar un barco, invalida también el listado de jugadores y las listas de pendientes de diseños', async () => {
    mockedFetchMyShips.mockResolvedValue([]);
    mockedCreateShips.mockResolvedValue([]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const user = userEvent.setup();
    renderPage(queryClient);

    await user.type(screen.getByLabelText('ID de cuenta'), '1001');
    await user.type(screen.getByLabelText('Nombre del barco'), 'Barco Nuevo');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => {
      expect(
        screen.getByText(/Registramos tu\(s\) barco\(s\)/),
      ).toBeInTheDocument();
    });

    const invalidatedKeys = invalidateSpy.mock.calls.map(
      (call) => call[0]?.queryKey,
    );
    expect(invalidatedKeys).toContainEqual(['ships-me']);
    expect(invalidatedKeys).toContainEqual(['players']);
    expect(invalidatedKeys).toContainEqual(['design-pending']);
  });

  it('rechaza un ID de cuenta no numérico antes de enviar el formulario', async () => {
    mockedFetchMyShips.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('ID de cuenta'), 'cuenta-abc');
    await user.type(screen.getByLabelText('Nombre del barco'), 'Barco Nuevo');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(
      await screen.findByText(
        'El ID de cuenta debe ser numérico, de máximo 15 dígitos.',
      ),
    ).toBeInTheDocument();
    expect(mockedCreateShips).not.toHaveBeenCalled();
  });
});
