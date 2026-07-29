import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { RafflesPage } from './RafflesPage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  actualizarVisibilidadSorteo,
  createSorteo,
  fetchSorteos,
  fetchSorteosPublicados,
  publicarSorteo,
  updateSorteo,
} from '../../features/raffles/api';
import { fetchPlayers } from '../../features/players/api';
import type { Sorteo } from '../../types/raffle';
import type { PlayerRow } from '../../types/player';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/raffles/api', () => ({
  fetchSorteos: vi.fn(),
  fetchSorteosPublicados: vi.fn(),
  createSorteo: vi.fn(),
  updateSorteo: vi.fn(),
  publicarSorteo: vi.fn(),
  actualizarVisibilidadSorteo: vi.fn(),
}));
vi.mock('../../features/players/api', () => ({
  fetchPlayers: vi.fn(),
}));

// Mismo patrón que el resto del proyecto: se mockea el ConfirmDialog para
// probar la lógica de esta pantalla, no la mecánica de Radix.
vi.mock('../../components/ConfirmDialog/ConfirmDialog', () => ({
  ConfirmDialog: ({
    trigger,
    onConfirm,
  }: {
    trigger: React.ReactNode;
    onConfirm: () => void;
  }) => <span onClick={onConfirm}>{trigger}</span>,
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchSorteos = vi.mocked(fetchSorteos);
const mockedFetchSorteosPublicados = vi.mocked(fetchSorteosPublicados);
const mockedCreateSorteo = vi.mocked(createSorteo);
const mockedUpdateSorteo = vi.mocked(updateSorteo);
const mockedPublicarSorteo = vi.mocked(publicarSorteo);
const mockedActualizarVisibilidadSorteo = vi.mocked(actualizarVisibilidadSorteo);
const mockedFetchPlayers = vi.mocked(fetchPlayers);

const barco: PlayerRow = {
  id: 'ship-1',
  userId: 'user-1',
  idCuenta: '3027',
  nombreBarco: 'chilenita',
  nivelMapa: 10,
  fullCanones: false,
  fullMastiles: false,
  fullCubiertasOro: false,
  fullCubiertasPerlas: false,
  imagenUrl: null,
  estadoUsuario: 'APROBADO',
  rolUsuario: 'JUGADOR',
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

const jugador: User = { ...admin, id: 'user-1', rol: 'JUGADOR' };

const sorteoBorrador: Sorteo = {
  id: 'sorteo-1',
  titulo: 'Sorteo de temporada',
  descripcion: 'Reglas del sorteo',
  imagenUrl: null,
  tipo: 'AZAR',
  estado: 'BORRADOR',
  fechaInicio: '2026-08-01T12:00:00.000Z',
  incluirTodosLosBarcos: true,
  visibleParaJugadores: true,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
  premios: [
    { id: 'premio-1', nombre: 'Cofre legendario', descripcion: null, imagenUrl: null, orden: 0, cantidadAlAgua: 0 },
  ],
  participantes: [],
  reglasTicket: [],
  criteriosRanking: [],
  ganadores: [],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RafflesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RafflesPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('un jugador ve el listado de solo lectura en vez de la administración de sorteos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchSorteosPublicados.mockResolvedValue([
      { ...sorteoBorrador, estado: 'PUBLICADO' },
    ]);

    renderPage();

    expect(await screen.findByText('Sorteo de temporada')).toBeInTheDocument();
    expect(mockedFetchSorteos).not.toHaveBeenCalled();
    expect(mockedFetchPlayers).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: 'Publicar' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el listado de sorteos con tipo y estado traducidos', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([sorteoBorrador]);

    renderPage();

    expect(await screen.findByText('Sorteo de temporada')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Al azar' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Borrador' })).toBeInTheDocument();
  });

  it('muestra el mensaje vacío si todavía no hay sorteos creados', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([]);
    mockedFetchSorteos.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText('Todavía no hay sorteos creados.'),
    ).toBeInTheDocument();
  });

  it('crea un sorteo AZAR con incluirTodosLosBarcos por defecto', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([]);
    mockedCreateSorteo.mockResolvedValue(sorteoBorrador);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Todavía no hay sorteos creados.');

    await user.type(screen.getByLabelText('Título'), 'Sorteo de prueba');
    await user.type(screen.getByLabelText('Descripción / reglas'), 'Reglas de prueba');
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-08-01T12:00');
    await user.type(screen.getByLabelText('Nombre'), 'Cofre de prueba');
    await user.click(screen.getByRole('button', { name: 'Crear sorteo' }));

    await waitFor(() => {
      expect(mockedCreateSorteo).toHaveBeenCalledWith(
        expect.objectContaining({
          titulo: 'Sorteo de prueba',
          descripcion: 'Reglas de prueba',
          tipo: 'AZAR',
          incluirTodosLosBarcos: true,
          participantesShipIds: undefined,
          premios: [
          expect.objectContaining({
            nombre: 'Cofre de prueba',
            orden: 0,
            cantidadAlAgua: 0,
          }),
        ],
        }),
      );
    });
  });

  it('exige incluir todos los barcos o elegir participantes en AZAR', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Todavía no hay sorteos creados.');

    await user.type(screen.getByLabelText('Título'), 'Sorteo de prueba');
    await user.type(screen.getByLabelText('Descripción / reglas'), 'Reglas de prueba');
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-08-01T12:00');
    await user.type(screen.getByLabelText('Nombre'), 'Cofre de prueba');
    await user.click(screen.getByLabelText('Incluir a todos los barcos del clan'));
    await user.click(screen.getByRole('button', { name: 'Crear sorteo' }));

    expect(
      await screen.findByText(
        'Incluí a todos los barcos o elegí al menos un participante.',
      ),
    ).toBeInTheDocument();
    expect(mockedCreateSorteo).not.toHaveBeenCalled();
  });

  it('crea un sorteo TICKETS con al menos una regla', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([]);
    mockedCreateSorteo.mockResolvedValue(sorteoBorrador);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Todavía no hay sorteos creados.');

    await user.type(screen.getByLabelText('Título'), 'Sorteo tickets');
    await user.type(screen.getByLabelText('Descripción / reglas'), 'Reglas de prueba');
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-08-01T12:00');
    await user.selectOptions(screen.getByLabelText('Tipo de sorteo'), 'TICKETS');
    await user.type(screen.getByLabelText('Nombre'), 'Cofre de prueba');
    await user.click(screen.getByRole('button', { name: 'Agregar regla de ticket' }));
    await user.type(screen.getByLabelText('Monto por ticket'), '150000000');
    await user.type(screen.getByLabelText('Desde'), '2026-07-01');
    await user.type(screen.getByLabelText('Hasta'), '2026-07-31');
    await user.click(screen.getByRole('button', { name: 'Crear sorteo' }));

    await waitFor(() => {
      expect(mockedCreateSorteo).toHaveBeenCalledWith(
        expect.objectContaining({
          tipo: 'TICKETS',
          reglasTicket: [
            expect.objectContaining({
              criterio: 'DONACION_ORO',
              montoPorTicket: 150000000,
            }),
          ],
        }),
      );
    });
  });

  it('rechaza un sorteo TICKETS sin ninguna regla de ticket', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Todavía no hay sorteos creados.');

    await user.type(screen.getByLabelText('Título'), 'Sorteo tickets');
    await user.type(screen.getByLabelText('Descripción / reglas'), 'Reglas de prueba');
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-08-01T12:00');
    await user.selectOptions(screen.getByLabelText('Tipo de sorteo'), 'TICKETS');
    await user.type(screen.getByLabelText('Nombre'), 'Cofre de prueba');
    await user.click(screen.getByRole('button', { name: 'Crear sorteo' }));

    expect(
      await screen.findByText('Agregá al menos una regla de ticket.'),
    ).toBeInTheDocument();
    expect(mockedCreateSorteo).not.toHaveBeenCalled();
  });

  it('edita un sorteo en borrador y llama a updateSorteo', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([sorteoBorrador]);
    mockedUpdateSorteo.mockResolvedValue(sorteoBorrador);

    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    expect(screen.getByDisplayValue('Sorteo de temporada')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateSorteo).toHaveBeenCalledWith(
        'sorteo-1',
        expect.objectContaining({ titulo: 'Sorteo de temporada' }),
      );
    });
  });

  it('publica un sorteo en borrador al confirmar', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([sorteoBorrador]);
    mockedPublicarSorteo.mockResolvedValue({ ...sorteoBorrador, estado: 'PUBLICADO' });

    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Publicar' }));

    await waitFor(() => {
      expect(mockedPublicarSorteo).toHaveBeenCalledWith('sorteo-1');
    });
  });

  it('no muestra el control de visibilidad para un sorteo en borrador', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([sorteoBorrador]);

    renderPage();

    await screen.findByText('Sorteo de temporada');
    expect(
      screen.queryByRole('checkbox', {
        name: 'Visible para jugadores: Sorteo de temporada',
      }),
    ).not.toBeInTheDocument();
  });

  it('un admin puede alternar la visibilidad de un sorteo publicado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([
      { ...sorteoBorrador, estado: 'PUBLICADO' },
    ]);
    mockedActualizarVisibilidadSorteo.mockResolvedValue({
      ...sorteoBorrador,
      estado: 'PUBLICADO',
      visibleParaJugadores: false,
    });

    const user = userEvent.setup();
    renderPage();

    const checkbox = await screen.findByRole('checkbox', {
      name: 'Visible para jugadores: Sorteo de temporada',
    });
    expect(checkbox).toBeChecked();

    await user.click(checkbox);

    await waitFor(() => {
      expect(mockedActualizarVisibilidadSorteo).toHaveBeenCalledWith(
        'sorteo-1',
        false,
      );
    });
  });

  it('no muestra acciones de editar/publicar para un sorteo ya publicado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchPlayers.mockResolvedValue([barco]);
    mockedFetchSorteos.mockResolvedValue([
      { ...sorteoBorrador, estado: 'PUBLICADO' },
    ]);

    renderPage();

    await screen.findByText('Sorteo de temporada');
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument();
  });
});
