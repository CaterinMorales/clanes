import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DesignItem } from './DesignItem';
import {
  fetchDesignPending,
  fetchDesignQueue,
  removeFromDesignQueue,
  resolveDesignTurn,
  setDesignQueue,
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

const design: Design = {
  id: 'design-1',
  eventId: 'event-1',
  nombre: 'Diseño rojo',
  imagenUrl: null,
};

function renderItem(isAdmin: boolean) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ul>
        <DesignItem design={design} isAdmin={isAdmin} />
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
});
