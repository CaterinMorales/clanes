import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeclareShipsPage } from './DeclareShipsPage';
import {
  createShips,
  deleteMyShip,
  fetchMyShips,
  updateMyShip,
  uploadShipImage,
} from '../../features/ships/api';
import type { MyShip } from '../../types/ship';
import { ApiError } from '../../lib/api';

vi.mock('../../features/ships/api', () => ({
  createShips: vi.fn(),
  fetchMyShips: vi.fn(),
  updateMyShip: vi.fn(),
  deleteMyShip: vi.fn(),
  uploadShipImage: vi.fn(),
}));

// El flujo de confirmación (Radix AlertDialog) no tiene precedente estable de
// test en este proyecto (ver PendingUsersPage.test.tsx) — se mockea para
// probar solo la lógica de esta pantalla, no la mecánica de Radix.
vi.mock('../../components/ConfirmDialog/ConfirmDialog', () => ({
  ConfirmDialog: ({
    trigger,
    onConfirm,
  }: {
    trigger: React.ReactNode;
    onConfirm: () => void;
  }) => <span onClick={onConfirm}>{trigger}</span>,
}));

const mockedFetchMyShips = vi.mocked(fetchMyShips);
const mockedCreateShips = vi.mocked(createShips);
const mockedUpdateMyShip = vi.mocked(updateMyShip);
const mockedDeleteMyShip = vi.mocked(deleteMyShip);
const mockedUploadShipImage = vi.mocked(uploadShipImage);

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
      imagenUrl: null,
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
      imagenUrl: null,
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

  const barcoPropio: MyShip = {
    id: 'ship-1',
    idCuenta: '1001',
    nombreBarco: 'Barco Propio',
    nivelMapa: 5,
    fullCanones: false,
    fullMastiles: false,
    fullCubiertasOro: false,
    fullCubiertasPerlas: false,
      imagenUrl: null,
  };

  it('un jugador puede editar una cuenta propia', async () => {
    mockedFetchMyShips.mockResolvedValue([barcoPropio]);
    mockedUpdateMyShip.mockResolvedValue({
      ...barcoPropio,
      nombreBarco: 'Nombre editado',
    } as never);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Barco Propio');
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    const nombreInput = screen.getByDisplayValue('Barco Propio');
    await user.clear(nombreInput);
    await user.type(nombreInput, 'Nombre editado');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateMyShip).toHaveBeenCalledWith('ship-1', {
        idCuenta: '1001',
        nombre: 'Nombre editado',
      });
    });
  });

  it('un jugador puede eliminar una cuenta sin registros asociados', async () => {
    mockedFetchMyShips.mockResolvedValue([barcoPropio]);
    mockedDeleteMyShip.mockResolvedValue(undefined);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Barco Propio');
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => {
      expect(mockedDeleteMyShip).toHaveBeenCalledWith('ship-1');
    });
  });

  it('si deleteMyShip rechaza por registros asociados, se muestra ese mensaje en un Alert', async () => {
    mockedFetchMyShips.mockResolvedValue([barcoPropio]);
    mockedDeleteMyShip.mockRejectedValue(
      new ApiError(
        'Esta cuenta ya tiene registros asociados a un diseño. Comunicate con un administrador para eliminarla.',
        400,
      ),
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Barco Propio');
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(
      await screen.findByText(
        'Esta cuenta ya tiene registros asociados a un diseño. Comunicate con un administrador para eliminarla.',
      ),
    ).toBeInTheDocument();
  });

  it('un barco sin imagen muestra el placeholder "Sin imagen"', async () => {
    mockedFetchMyShips.mockResolvedValue([barcoPropio]);

    renderPage();

    await screen.findByText('Barco Propio');
    expect(screen.getByText('Sin imagen')).toBeInTheDocument();
  });

  it('un jugador puede subir una imagen para su barco, y se invalida el listado de jugadores', async () => {
    mockedFetchMyShips.mockResolvedValue([barcoPropio]);
    mockedUploadShipImage.mockResolvedValue({
      ...barcoPropio,
      imagenUrl: 'https://res.cloudinary.com/demo/image/upload/barco.jpg',
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const user = userEvent.setup();
    renderPage(queryClient);

    await screen.findByText('Barco Propio');

    const archivo = new File(['contenido'], 'barco.png', {
      type: 'image/png',
    });
    const input = screen.getByLabelText('Subir imagen para Barco Propio');
    await user.upload(input, archivo);

    await waitFor(() => {
      expect(mockedUploadShipImage).toHaveBeenCalledWith('ship-1', archivo);
    });

    const invalidatedKeys = invalidateSpy.mock.calls.map(
      (call) => call[0]?.queryKey,
    );
    expect(invalidatedKeys).toContainEqual(['ships-me']);
    expect(invalidatedKeys).toContainEqual(['players']);
  });
});
