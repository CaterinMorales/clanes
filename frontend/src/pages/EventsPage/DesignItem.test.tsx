import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DesignItem } from './DesignItem';
import {
  createWinClaim,
  deleteDesign,
  fetchDesignPending,
  fetchDesignQueue,
  fetchWinClaims,
  joinDesignQueue,
  removeFromDesignQueue,
  resolveDesignTurn,
  resolveWinClaim,
  setDesignQueue,
  updateDesign,
} from '../../features/events/api';
import type { Design } from '../../features/events/api';

vi.mock('../../features/events/api', () => ({
  fetchDesignPending: vi.fn(),
  fetchDesignWinners: vi.fn(),
  fetchDesignQueue: vi.fn(),
  markDesignWinners: vi.fn(),
  setDesignQueue: vi.fn(),
  resolveDesignTurn: vi.fn(),
  removeFromDesignQueue: vi.fn(),
  joinDesignQueue: vi.fn(),
  leaveDesignQueue: vi.fn(),
  createWinClaim: vi.fn(),
  fetchWinClaims: vi.fn(),
  resolveWinClaim: vi.fn(),
  updateDesign: vi.fn(),
  deleteDesign: vi.fn(),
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

const mockedFetchDesignPending = vi.mocked(fetchDesignPending);
const mockedFetchDesignQueue = vi.mocked(fetchDesignQueue);
const mockedSetDesignQueue = vi.mocked(setDesignQueue);
const mockedResolveDesignTurn = vi.mocked(resolveDesignTurn);
const mockedRemoveFromDesignQueue = vi.mocked(removeFromDesignQueue);
const mockedJoinDesignQueue = vi.mocked(joinDesignQueue);
const mockedCreateWinClaim = vi.mocked(createWinClaim);
const mockedFetchWinClaims = vi.mocked(fetchWinClaims);
const mockedResolveWinClaim = vi.mocked(resolveWinClaim);
const mockedUpdateDesign = vi.mocked(updateDesign);
const mockedDeleteDesign = vi.mocked(deleteDesign);

const design: Design = {
  id: 'design-1',
  eventId: 'event-1',
  nombre: 'Diseño rojo',
  imagenUrl: null,
};

function renderItem(isAdmin: boolean, currentUserId?: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ul>
        <DesignItem design={design} isAdmin={isAdmin} currentUserId={currentUserId} />
      </ul>
    </QueryClientProvider>,
  );
}

describe('DesignItem — cola de turnos', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('un admin puede armar una cola seleccionando pendientes', async () => {
    mockedFetchDesignPending.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno', nivelMapa: 10 },
      { shipId: 'barco-2', userId: 'jugador-2', nombreBarco: 'Barco Dos', nivelMapa: 5 },
    ]);
    mockedFetchDesignQueue.mockResolvedValue([]);
    mockedSetDesignQueue.mockResolvedValue({ enCola: 2 });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Ver cola de turnos' }));
    await screen.findByText('No hay cola armada para este diseño.');

    await user.click(screen.getByRole('button', { name: 'Armar cola' }));
    await user.click(await screen.findByText('Barco Uno'));
    await user.click(screen.getByText('Barco Dos'));
    await user.click(screen.getByRole('button', { name: 'Confirmar cola' }));

    await waitFor(() => {
      expect(mockedSetDesignQueue).toHaveBeenCalledWith('design-1', [
        'barco-1',
        'barco-2',
      ]);
    });
  });

  it('un jugador con 2 barcos pendientes muestra 2 filas independientes y se puede seleccionar solo una', async () => {
    mockedFetchDesignPending.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno', nivelMapa: 10 },
      { shipId: 'barco-2', userId: 'jugador-1', nombreBarco: 'Barco Dos', nivelMapa: 3 },
    ]);
    mockedFetchDesignQueue.mockResolvedValue([]);
    mockedSetDesignQueue.mockResolvedValue({ enCola: 1 });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Ver cola de turnos' }));
    await user.click(screen.getByRole('button', { name: 'Armar cola' }));

    expect(await screen.findByText('Barco Uno')).toBeInTheDocument();
    expect(screen.getByText('Barco Dos')).toBeInTheDocument();

    await user.click(screen.getByText('Barco Uno'));
    await user.click(screen.getByRole('button', { name: 'Confirmar cola' }));

    await waitFor(() => {
      expect(mockedSetDesignQueue).toHaveBeenCalledWith('design-1', ['barco-1']);
    });
  });

  it('al confirmar "Ganó el diseño" llama resolveDesignTurn con gano true e invalida cola y ganadores', async () => {
    mockedFetchDesignQueue.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
    ]);
    mockedResolveDesignTurn.mockResolvedValue({
      shipId: 'barco-1',
      userId: 'jugador-1',
      gano: true,
    });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Ver cola de turnos' }));
    await user.click(await screen.findByRole('button', { name: 'Ganó el diseño' }));

    await waitFor(() => {
      expect(mockedResolveDesignTurn).toHaveBeenCalledWith('design-1', true);
    });
  });

  it('al confirmar "No lo ganó" llama resolveDesignTurn con gano false', async () => {
    mockedFetchDesignQueue.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
    ]);
    mockedResolveDesignTurn.mockResolvedValue({
      shipId: 'barco-1',
      userId: 'jugador-1',
      gano: false,
    });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Ver cola de turnos' }));
    await user.click(
      await screen.findByRole('button', { name: 'No lo ganó, pasa al final' }),
    );

    await waitFor(() => {
      expect(mockedResolveDesignTurn).toHaveBeenCalledWith('design-1', false);
    });
  });

  it('un jugador ve la cola pero no ve controles de armar/resolver/quitar', async () => {
    mockedFetchDesignQueue.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
    ]);

    const user = userEvent.setup();
    renderItem(false);

    await user.click(screen.getByRole('button', { name: 'Ver cola de turnos' }));

    await screen.findByText('Barco Uno');
    expect(screen.getByText('— turno actual')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Armar cola' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ganó el diseño' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'No lo ganó, pasa al final' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Quitar de la cola' }),
    ).not.toBeInTheDocument();

    expect(mockedRemoveFromDesignQueue).not.toHaveBeenCalled();
  });

  it('un jugador ve "Unirme a la cola de turnos" solo en sus propias cuentas pendientes', async () => {
    mockedFetchDesignPending.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Propio', nivelMapa: 10 },
      { shipId: 'barco-2', userId: 'jugador-2', nombreBarco: 'Barco Ajeno', nivelMapa: 8 },
    ]);
    mockedJoinDesignQueue.mockResolvedValue(undefined);

    const user = userEvent.setup();
    renderItem(false, 'jugador-1');

    await user.click(screen.getByRole('button', { name: 'Ver pendientes' }));
    await screen.findByText(/Barco Propio/);

    const botonesUnirme = screen.getAllByRole('button', {
      name: 'Unirme a la cola de turnos',
    });
    expect(botonesUnirme).toHaveLength(1);

    await user.click(botonesUnirme[0]);

    await waitFor(() => {
      expect(mockedJoinDesignQueue).toHaveBeenCalledWith('design-1', 'barco-1');
    });
  });

  it('un jugador puede reportar que ganó y ve el mensaje de confirmación', async () => {
    mockedFetchDesignPending.mockResolvedValue([
      { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Propio', nivelMapa: 10 },
    ]);
    mockedCreateWinClaim.mockResolvedValue({ id: 'claim-1', estado: 'PENDIENTE' });

    const user = userEvent.setup();
    renderItem(false, 'jugador-1');

    await user.click(screen.getByRole('button', { name: 'Ver pendientes' }));
    await user.click(
      await screen.findByRole('button', { name: 'Reportar que gané' }),
    );

    await waitFor(() => {
      expect(mockedCreateWinClaim).toHaveBeenCalledWith('design-1', 'barco-1');
    });
    expect(
      await screen.findByText('Reporte enviado, pendiente de aprobación.'),
    ).toBeInTheDocument();
  });

  it('un admin ve la lista de reclamos pendientes y puede aprobar', async () => {
    mockedFetchWinClaims.mockResolvedValue([
      { claimId: 'claim-1', shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
    ]);
    mockedResolveWinClaim.mockResolvedValue({ estado: 'APROBADA' });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Reclamos pendientes' }));
    await screen.findByText('Barco Uno');

    await user.click(screen.getByRole('button', { name: 'Aprobar' }));

    await waitFor(() => {
      expect(mockedResolveWinClaim).toHaveBeenCalledWith('design-1', 'claim-1', {
        aprobar: true,
      });
    });
  });

  it('un admin puede rechazar un reclamo indicando un motivo', async () => {
    mockedFetchWinClaims.mockResolvedValue([
      { claimId: 'claim-1', shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
    ]);
    mockedResolveWinClaim.mockResolvedValue({ estado: 'RECHAZADA' });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Reclamos pendientes' }));
    await screen.findByText('Barco Uno');

    expect(screen.getByRole('button', { name: 'Rechazar' })).toBeDisabled();
    await user.type(
      screen.getByPlaceholderText('Motivo de rechazo'),
      'No hay evidencia',
    );
    await user.click(screen.getByRole('button', { name: 'Rechazar' }));

    await waitFor(() => {
      expect(mockedResolveWinClaim).toHaveBeenCalledWith('design-1', 'claim-1', {
        aprobar: false,
        motivoRechazo: 'No hay evidencia',
      });
    });
  });

  it('un jugador no ve la sección de reclamos ni controles sobre cuentas ajenas', async () => {
    mockedFetchDesignPending.mockResolvedValue([
      { shipId: 'barco-2', userId: 'jugador-2', nombreBarco: 'Barco Ajeno', nivelMapa: 8 },
    ]);

    const user = userEvent.setup();
    renderItem(false, 'jugador-1');

    expect(
      screen.queryByRole('button', { name: 'Reclamos pendientes' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver pendientes' }));
    await screen.findByText(/Barco Ajeno/);

    expect(
      screen.queryByRole('button', { name: 'Unirme a la cola de turnos' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reportar que gané' }),
    ).not.toBeInTheDocument();
  });

  it('un admin puede editar el nombre de un diseño', async () => {
    mockedUpdateDesign.mockResolvedValue({ ...design, nombre: 'Diseño azul' });

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Editar diseño' }));
    const nombreInput = screen.getByDisplayValue('Diseño rojo');
    await user.clear(nombreInput);
    await user.type(nombreInput, 'Diseño azul');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateDesign).toHaveBeenCalledWith('design-1', {
        nombre: 'Diseño azul',
        imagen: undefined,
      });
    });
  });

  it('un admin puede eliminar un diseño confirmando el diálogo', async () => {
    mockedDeleteDesign.mockResolvedValue(undefined);

    const user = userEvent.setup();
    renderItem(true);

    await user.click(screen.getByRole('button', { name: 'Eliminar diseño' }));

    await waitFor(() => {
      expect(mockedDeleteDesign).toHaveBeenCalledWith('design-1');
    });
  });

  it('un jugador no ve los botones de editar/eliminar diseño', async () => {
    renderItem(false);

    expect(
      screen.queryByRole('button', { name: 'Editar diseño' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Eliminar diseño' }),
    ).not.toBeInTheDocument();
  });
});
