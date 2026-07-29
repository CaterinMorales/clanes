import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RaffleDetailPage } from './RaffleDetailPage';
import {
  fetchSorteo,
  fetchSorteoParticipantes,
} from '../../features/raffles/api';
import type { Sorteo, SorteoParticipantesResponse } from '../../types/raffle';

vi.mock('../../features/raffles/api', () => ({
  fetchSorteo: vi.fn(),
  fetchSorteoParticipantes: vi.fn(),
}));

const mockedFetchSorteo = vi.mocked(fetchSorteo);
const mockedFetchSorteoParticipantes = vi.mocked(fetchSorteoParticipantes);

const sorteoTickets: Sorteo = {
  id: 'sorteo-1',
  titulo: 'Sorteo de temporada',
  descripcion: 'Reglas del sorteo',
  imagenUrl: null,
  tipo: 'TICKETS',
  estado: 'EN_CURSO',
  fechaInicio: '2026-08-01T12:00:00.000Z',
  incluirTodosLosBarcos: false,
  visibleParaJugadores: true,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
  premios: [
    {
      id: 'premio-1',
      nombre: 'Cofre legendario',
      descripcion: 'Un cofre especial',
      imagenUrl: null,
      orden: 0,
      cantidadAlAgua: 0,
    },
    {
      id: 'premio-2',
      nombre: 'Cofre de perlas',
      descripcion: null,
      imagenUrl: null,
      orden: 1,
      cantidadAlAgua: 0,
    },
  ],
  participantes: [],
  reglasTicket: [],
  criteriosRanking: [],
  ganadores: [
    {
      id: 'ganador-1',
      premioId: 'premio-1',
      shipId: 'ship-1',
      fecha: '2026-07-15T00:00:00.000Z',
      estado: 'VALIDO',
      ship: { id: 'ship-1', nombre: 'chilenita', idCuenta: '3027' },
    },
  ],
};

function renderPage(id = 'sorteo-1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/sorteos/${id}`]}>
        <Routes>
          <Route path="/sorteos/:id" element={<RaffleDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RaffleDetailPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el título, la descripción y el estado del sorteo', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    mockedFetchSorteoParticipantes.mockResolvedValue({
      tipo: 'TICKETS',
      participantes: [],
    });

    renderPage();

    expect(await screen.findByText('Sorteo de temporada')).toBeInTheDocument();
    expect(screen.getByText('Reglas del sorteo')).toBeInTheDocument();
    expect(screen.getByText('En curso')).toBeInTheDocument();
  });

  it('muestra el ganador de un premio ya asignado y "sin definir" para el que falta', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    mockedFetchSorteoParticipantes.mockResolvedValue({
      tipo: 'TICKETS',
      participantes: [],
    });

    renderPage();

    expect(
      await screen.findByText('Ganador: chilenita (3027)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Todavía sin definir')).toBeInTheDocument();
  });

  it('muestra el listado de participantes con la cantidad de tickets, en una tabla', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    const participantes: SorteoParticipantesResponse = {
      tipo: 'TICKETS',
      participantes: [
        {
          shipId: 'ship-1',
          nombreBarco: 'chilenita',
          idCuenta: '3027',
          tickets: 3,
          faltanParaProximoTicket: [],
          progresoProximoTicket: [],
        },
        {
          shipId: 'ship-2',
          nombreBarco: 'chilenitaa',
          idCuenta: '3109',
          tickets: 1,
          faltanParaProximoTicket: [],
          progresoProximoTicket: [],
        },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderPage();

    expect(await screen.findByText('chilenita')).toBeInTheDocument();
    expect(screen.getByText('3027')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('chilenitaa')).toBeInTheDocument();
    expect(screen.getByText('3109')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('muestra una barra de progreso con el acumulado y el total hacia el próximo ticket', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    const participantes: SorteoParticipantesResponse = {
      tipo: 'TICKETS',
      participantes: [
        {
          shipId: 'ship-1',
          nombreBarco: 'chilenita',
          idCuenta: '3027',
          tickets: 1,
          faltanParaProximoTicket: [{ moneda: 'ORO', monto: 100_000_000 }],
          progresoProximoTicket: [
            { moneda: 'ORO', actual: 50_000_000, total: 150_000_000 },
          ],
        },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderPage();

    expect(
      await screen.findByText('50.000.000 / 150.000.000 ORO'),
    ).toBeInTheDocument();
  });

  it('muestra una barra de progreso por cada regla combinada (oro + perlas)', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    const participantes: SorteoParticipantesResponse = {
      tipo: 'TICKETS',
      participantes: [
        {
          shipId: 'ship-1',
          nombreBarco: 'chilenita',
          idCuenta: '3027',
          tickets: 2,
          faltanParaProximoTicket: [
            { moneda: 'ORO', monto: 100_000_000 },
            { moneda: 'PERLAS', monto: 50_000_000 },
          ],
          progresoProximoTicket: [
            { moneda: 'ORO', actual: 50_000_000, total: 150_000_000 },
            { moneda: 'PERLAS', actual: 0, total: 50_000_000 },
          ],
        },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderPage();

    expect(
      await screen.findByText('50.000.000 / 150.000.000 ORO'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('0 / 50.000.000 PERLAS'),
    ).toBeInTheDocument();
  });

  it('no muestra ninguna barra de progreso si no hay reglas de ticket aplicables', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    const participantes: SorteoParticipantesResponse = {
      tipo: 'TICKETS',
      participantes: [
        {
          shipId: 'ship-1',
          nombreBarco: 'chilenita',
          idCuenta: '3027',
          tickets: 1,
          faltanParaProximoTicket: [],
          progresoProximoTicket: [],
        },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderPage();

    expect(await screen.findByText('chilenita')).toBeInTheDocument();
    expect(
      screen.queryByText(/\d[\d.]* \/ [\d.]* (ORO|PERLAS)/),
    ).not.toBeInTheDocument();
  });

  it('muestra la tabla ordenada con el valor de la métrica para RANKING', async () => {
    mockedFetchSorteo.mockResolvedValue({ ...sorteoTickets, tipo: 'RANKING' });
    const participantes: SorteoParticipantesResponse = {
      tipo: 'RANKING',
      participantes: [
        { shipId: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027', valor: 5 },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderPage();

    expect(await screen.findByText('chilenita')).toBeInTheDocument();
    expect(screen.getByText('3027')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('muestra la tabla de participantes para AZAR, sin columna de métrica', async () => {
    mockedFetchSorteo.mockResolvedValue({ ...sorteoTickets, tipo: 'AZAR' });
    const participantes: SorteoParticipantesResponse = {
      tipo: 'AZAR',
      participantes: [
        { shipId: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027' },
      ],
    };
    mockedFetchSorteoParticipantes.mockResolvedValue(participantes);

    renderPage();

    expect(await screen.findByText('chilenita')).toBeInTheDocument();
    expect(screen.getByText('3027')).toBeInTheDocument();
    expect(screen.queryByText('Tickets')).not.toBeInTheDocument();
    expect(screen.queryByText('Valor')).not.toBeInTheDocument();
  });

  it('muestra un mensaje cuando todavía no hay participantes habilitados', async () => {
    mockedFetchSorteo.mockResolvedValue(sorteoTickets);
    mockedFetchSorteoParticipantes.mockResolvedValue({
      tipo: 'TICKETS',
      participantes: [],
    });

    renderPage();

    expect(
      await screen.findByText('Todavía no hay participantes habilitados.'),
    ).toBeInTheDocument();
  });

  it('muestra un mensaje de error si no se pudo cargar el sorteo', async () => {
    mockedFetchSorteo.mockRejectedValue(new Error('fail'));
    mockedFetchSorteoParticipantes.mockResolvedValue({
      tipo: 'AZAR',
      participantes: [],
    });

    renderPage();

    expect(
      await screen.findByText('No se pudo cargar el sorteo.'),
    ).toBeInTheDocument();
  });
});
