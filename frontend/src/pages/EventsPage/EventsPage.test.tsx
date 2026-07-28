import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EventsPage } from './EventsPage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  createEvent,
  fetchEvents,
  updateEvent,
} from '../../features/events/api';
import type { EventRow } from '../../features/events/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/events/api', () => ({
  fetchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  createDesign: vi.fn(),
  fetchDesignPending: vi.fn(),
  fetchDesignWinners: vi.fn(),
  markDesignWinners: vi.fn(),
  fetchDesignQueue: vi.fn(),
  setDesignQueue: vi.fn(),
  resolveDesignTurn: vi.fn(),
  removeFromDesignQueue: vi.fn(),
  joinDesignQueue: vi.fn(),
  leaveDesignQueue: vi.fn(),
  createWinClaim: vi.fn(),
  fetchWinClaims: vi.fn(),
  resolveWinClaim: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchEvents = vi.mocked(fetchEvents);
const mockedCreateEvent = vi.mocked(createEvent);
const mockedUpdateEvent = vi.mocked(updateEvent);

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

const admin: User = {
  id: 'user-admin',
  email: 'admin@example.com',
  nombre: 'Admin',
  googleId: 'google-admin',
  rol: 'ADMIN',
  estado: 'APROBADO',
  onboardingVisto: true,
  rachaActual: 0,
  rachaMaxima: 0,
  ultimaFechaRacha: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const eventoEnCurso: EventRow = {
  id: 'event-1',
  nombre: 'Guerra en curso',
  fechaInicio: '2026-01-01T00:00:00.000Z',
  fechaFin: null,
  estado: 'EN_CURSO',
  designs: [],
};

const eventoFinalizado: EventRow = {
  id: 'event-2',
  nombre: 'Guerra finalizada',
  fechaInicio: '2025-01-01T00:00:00.000Z',
  fechaFin: '2025-01-02T00:00:00.000Z',
  estado: 'FINALIZADO',
  designs: [],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <EventsPage />
    </QueryClientProvider>,
  );
}

describe('EventsPage', () => {
  it('muestra el estado de cada evento con su etiqueta', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchEvents.mockResolvedValue([eventoEnCurso]);

    renderPage();

    expect(await screen.findByText('Guerra en curso')).toBeInTheDocument();
    expect(screen.getByText('En curso')).toBeInTheDocument();
  });

  it('por defecto no pide eventos finalizados; al activar "Ver finalizados" los vuelve a pedir incluyéndolos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchEvents.mockResolvedValueOnce([eventoEnCurso]);
    mockedFetchEvents.mockResolvedValueOnce([eventoEnCurso, eventoFinalizado]);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Guerra en curso');
    expect(mockedFetchEvents).toHaveBeenCalledWith(false);

    await user.click(screen.getByLabelText('Ver finalizados'));

    await waitFor(() => {
      expect(mockedFetchEvents).toHaveBeenCalledWith(true);
    });
    expect(await screen.findByText('Guerra finalizada')).toBeInTheDocument();
    expect(screen.getByText('Finalizado')).toBeInTheDocument();
  });

  it('un admin puede elegir la zona horaria del evento, y la fecha se convierte a UTC antes de enviarla', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchEvents.mockResolvedValue([]);
    mockedCreateEvent.mockResolvedValue(eventoEnCurso);

    const user = userEvent.setup();
    renderPage();

    const nombreInput = await screen.findByLabelText('Nombre del evento');
    await user.type(nombreInput, 'Evento con zona');
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-08-01');
    await user.type(screen.getByLabelText('Hora de inicio'), '10:00');
    await user.selectOptions(
      screen.getByLabelText('Zona horaria'),
      'America/Bogota',
    );
    await user.click(screen.getByRole('button', { name: 'Crear evento' }));

    await waitFor(() => {
      expect(mockedCreateEvent).toHaveBeenCalled();
    });
    const enviado = mockedCreateEvent.mock.calls[0][0];
    expect(enviado.nombre).toBe('Evento con zona');
    // 10:00 en Colombia (GMT-5) equivale a 15:00 UTC.
    expect(enviado.fechaInicio).toBe('2026-08-01T15:00:00.000Z');
  });

  it('un jugador no ve ningún botón "Editar evento"', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchEvents.mockResolvedValue([eventoEnCurso]);

    renderPage();

    await screen.findByText('Guerra en curso');
    expect(
      screen.queryByRole('button', { name: 'Editar evento' }),
    ).not.toBeInTheDocument();
  });

  it('un admin puede editar un evento existente y las fechas se convierten a UTC', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchEvents.mockResolvedValue([eventoEnCurso]);
    mockedUpdateEvent.mockResolvedValue(eventoEnCurso);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Guerra en curso');
    await user.click(screen.getByRole('button', { name: 'Editar evento' }));

    const editForm = screen
      .getByRole('button', { name: 'Guardar cambios' })
      .closest('form') as HTMLFormElement;
    const scoped = within(editForm);

    await user.selectOptions(
      scoped.getByLabelText('Zona horaria'),
      'America/Bogota',
    );
    const fechaInicioInput = scoped.getByLabelText(
      'Fecha de inicio',
    ) as HTMLInputElement;
    await user.clear(fechaInicioInput);
    await user.type(fechaInicioInput, '2026-09-01');
    const horaInicioInput = scoped.getByLabelText(
      'Hora de inicio',
    ) as HTMLInputElement;
    await user.clear(horaInicioInput);
    await user.type(horaInicioInput, '10:00');

    await user.click(scoped.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateEvent).toHaveBeenCalled();
    });
    const [id, enviado] = mockedUpdateEvent.mock.calls[0];
    expect(id).toBe('event-1');
    // 10:00 en Colombia (GMT-5) equivale a 15:00 UTC.
    expect(enviado.fechaInicio).toBe('2026-09-01T15:00:00.000Z');
  });

  it('al cambiar la zona horaria en el formulario de edición, los campos se recalculan desde el UTC original', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    // 2026-01-01T00:00:00.000Z equivale a 2025-12-31 19:00 en Colombia (GMT-5).
    mockedFetchEvents.mockResolvedValue([eventoEnCurso]);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Guerra en curso');
    await user.click(screen.getByRole('button', { name: 'Editar evento' }));

    const editForm = screen
      .getByRole('button', { name: 'Guardar cambios' })
      .closest('form') as HTMLFormElement;
    const scoped = within(editForm);

    await user.selectOptions(
      scoped.getByLabelText('Zona horaria'),
      'America/Bogota',
    );

    await waitFor(() => {
      expect(
        (scoped.getByLabelText('Fecha de inicio') as HTMLInputElement).value,
      ).toBe('2025-12-31');
      expect(
        (scoped.getByLabelText('Hora de inicio') as HTMLInputElement).value,
      ).toBe('19:00');
    });
  });
});
