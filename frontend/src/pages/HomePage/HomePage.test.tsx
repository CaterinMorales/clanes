import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HomePage } from './HomePage';
import { fetchCurrentUser } from '../../features/users/api';
import {
  createAnnouncement,
  fetchAnnouncements,
} from '../../features/announcements/api';
import {
  fetchClanSettings,
  updateClanSettings,
} from '../../features/clanSettings/api';
import { fetchEvents } from '../../features/events/api';
import { fetchSorteosPublicados } from '../../features/raffles/api';
import type { Announcement } from '../../features/announcements/api';
import type { ClanSettings } from '../../features/clanSettings/api';
import type { User } from '../../types/user';

vi.mock('../../features/users/api', () => ({
  fetchCurrentUser: vi.fn(),
}));
vi.mock('../../features/announcements/api', () => ({
  fetchAnnouncements: vi.fn(),
  createAnnouncement: vi.fn(),
  updateAnnouncement: vi.fn(),
  deleteAnnouncement: vi.fn(),
}));
vi.mock('../../features/clanSettings/api', () => ({
  fetchClanSettings: vi.fn(),
  updateClanSettings: vi.fn(),
}));
vi.mock('../../features/events/api', () => ({
  fetchEvents: vi.fn(),
}));
vi.mock('../../features/raffles/api', () => ({
  fetchSorteosPublicados: vi.fn(),
  fetchSorteoParticipantes: vi.fn(),
}));

const mockedFetchCurrentUser = vi.mocked(fetchCurrentUser);
const mockedFetchAnnouncements = vi.mocked(fetchAnnouncements);
const mockedCreateAnnouncement = vi.mocked(createAnnouncement);
const mockedFetchClanSettings = vi.mocked(fetchClanSettings);
const mockedUpdateClanSettings = vi.mocked(updateClanSettings);
const mockedFetchEvents = vi.mocked(fetchEvents);
const mockedFetchSorteosPublicados = vi.mocked(fetchSorteosPublicados);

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

const emptySettings: ClanSettings = {
  id: 'singleton',
  teamspeakUrl: null,
  discordUrl: null,
  whatsappUrl: null,
  youtubeUrl: null,
  discordWebhookUrl: null,
  discordWebhookAccionesUrl: null,
  updatedAt: null,
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    mockedFetchSorteosPublicados.mockResolvedValue([]);
  });

  it('un jugador ve los anuncios y las redes sociales configuradas, sin controles de edición', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([
      {
        id: 'ann-1',
        titulo: 'Guerra de clanes',
        contenido: 'Este fin de semana',
        linkUrl: null,
        autorId: 'user-admin',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    mockedFetchClanSettings.mockResolvedValue({
      ...emptySettings,
      discordUrl: 'https://discord.gg/clan',
    });
    mockedFetchEvents.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Guerra de clanes')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Discord' })).toHaveAttribute(
      'href',
      'https://discord.gg/clan',
    );
    expect(
      screen.queryByRole('button', { name: 'Publicar anuncio' }),
    ).not.toBeInTheDocument();
  });

  it('un jugador ve un botón para copiar el valor de TeamSpeak en vez de un link', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue({
      ...emptySettings,
      teamspeakUrl: 'ts.clan-ejemplo.com:9987',
    });
    mockedFetchEvents.mockResolvedValue([]);

    // userEvent.setup() instala su propio stub de navigator.clipboard (para
    // simular copy/paste) — hay que definir el nuestro DESPUÉS de llamarlo,
    // si no queda pisado por el de la librería.
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    renderPage();

    expect(
      screen.queryByRole('link', { name: 'TeamSpeak' }),
    ).not.toBeInTheDocument();
    const boton = await screen.findByRole('button', {
      name: 'Copiar TeamSpeak',
    });

    await user.click(boton);

    expect(writeText).toHaveBeenCalledWith('ts.clan-ejemplo.com:9987');
    expect(
      await screen.findByRole('button', { name: '¡Copiado!' }),
    ).toBeInTheDocument();
  });

  it('un admin puede publicar un anuncio nuevo y aparece de inmediato en el listado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchAnnouncements.mockResolvedValueOnce([]);
    const nuevoAnuncio: Announcement = {
      id: 'ann-2',
      titulo: 'Nuevo evento',
      contenido: 'Detalles del evento',
      linkUrl: null,
      autorId: 'user-admin',
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    mockedFetchAnnouncements.mockResolvedValueOnce([nuevoAnuncio]);
    mockedCreateAnnouncement.mockResolvedValue(nuevoAnuncio);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Todavía no hay anuncios publicados.');

    await user.type(screen.getByLabelText('Título'), 'Nuevo evento');
    await user.type(screen.getByLabelText('Contenido'), 'Detalles del evento');
    await user.click(screen.getByRole('button', { name: 'Publicar anuncio' }));

    await waitFor(() => {
      expect(mockedCreateAnnouncement).toHaveBeenCalled();
    });
    expect(mockedCreateAnnouncement.mock.calls[0][0]).toEqual({
      titulo: 'Nuevo evento',
      contenido: 'Detalles del evento',
    });

    expect(await screen.findByDisplayValue('Nuevo evento')).toBeInTheDocument();
  });

  it('un admin puede guardar una red social y se refleja al perder el foco del campo', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);
    mockedUpdateClanSettings.mockResolvedValue({
      ...emptySettings,
      discordUrl: 'https://discord.gg/clan',
    });

    const user = userEvent.setup();
    renderPage();

    const discordInput = await screen.findByLabelText('Discord');
    await user.type(discordInput, 'https://discord.gg/clan');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateClanSettings).toHaveBeenCalled();
    });
    expect(mockedUpdateClanSettings.mock.calls[0][0]).toEqual({
      discordUrl: 'https://discord.gg/clan',
    });
  });

  it('un admin puede configurar el webhook general de Discord de forma independiente', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);
    mockedUpdateClanSettings.mockResolvedValue({
      ...emptySettings,
      discordWebhookUrl: 'https://discord.com/api/webhooks/general',
    });

    const user = userEvent.setup();
    renderPage();

    const input = await screen.findByLabelText('Webhook — avisos generales');
    await user.type(input, 'https://discord.com/api/webhooks/general');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateClanSettings).toHaveBeenCalled();
    });
    expect(mockedUpdateClanSettings.mock.calls.at(-1)?.[0]).toEqual({
      discordWebhookUrl: 'https://discord.com/api/webhooks/general',
    });
  });

  it('un admin puede configurar el webhook de acciones de Discord de forma independiente', async () => {
    mockedFetchCurrentUser.mockResolvedValue(admin);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);
    mockedUpdateClanSettings.mockResolvedValue({
      ...emptySettings,
      discordWebhookAccionesUrl: 'https://discord.com/api/webhooks/acciones',
    });

    const user = userEvent.setup();
    renderPage();

    const input = await screen.findByLabelText('Webhook — requiere tu acción');
    await user.type(input, 'https://discord.com/api/webhooks/acciones');
    await user.tab();

    await waitFor(() => {
      expect(mockedUpdateClanSettings).toHaveBeenCalled();
    });
    expect(mockedUpdateClanSettings.mock.calls.at(-1)?.[0]).toEqual({
      discordWebhookAccionesUrl: 'https://discord.com/api/webhooks/acciones',
    });
  });

  it('un jugador no ve la sección de webhooks de Discord', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);

    renderPage();

    await screen.findByText('Redes sociales del clan');
    expect(
      screen.queryByText('Notificaciones de Discord (webhooks)'),
    ).not.toBeInTheDocument();
  });

  it('muestra la cuenta regresiva del próximo evento', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([
      {
        id: 'event-1',
        nombre: 'Guerra de clanes',
        fechaInicio: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        fechaFin: null,
        estado: 'PROXIMAMENTE',
        designs: [],
      },
    ]);

    renderPage();

    expect(await screen.findByText('Próximo evento')).toBeInTheDocument();
    expect(screen.getByText('Guerra de clanes')).toBeInTheDocument();
    expect(screen.getByText('Comienza en')).toBeInTheDocument();
  });

  it('muestra un sorteo publicado con su cuenta regresiva', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);
    mockedFetchSorteosPublicados.mockResolvedValue([
      {
        id: 'sorteo-1',
        titulo: 'Sorteo de temporada',
        descripcion: 'Reglas del sorteo',
        imagenUrl: null,
        tipo: 'AZAR',
        estado: 'PUBLICADO',
        fechaInicio: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        incluirTodosLosBarcos: true,
        visibleParaJugadores: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        premios: [],
        participantes: [],
        reglasTicket: [],
        criteriosRanking: [],
        ganadores: [],
      },
    ]);

    renderPage();

    expect(await screen.findByText('Sorteos')).toBeInTheDocument();
    expect(screen.getByText('Sorteo de temporada')).toBeInTheDocument();
    expect(screen.getByText('Reglas del sorteo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sorteo de temporada/ })).toHaveAttribute(
      'href',
      '/sorteos/sorteo-1',
    );
  });

  it('no muestra la sección de sorteos si no hay ninguno publicado', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);

    renderPage();

    await screen.findByText('Redes sociales del clan');
    expect(screen.queryByText('Sorteos')).not.toBeInTheDocument();
  });

  it('un anuncio con link (ej. de un sorteo publicado) muestra "Ver más"', async () => {
    mockedFetchCurrentUser.mockResolvedValue(jugador);
    mockedFetchAnnouncements.mockResolvedValue([
      {
        id: 'ann-1',
        titulo: 'Nuevo sorteo: Sorteo de temporada',
        contenido: 'Se publicó el sorteo "Sorteo de temporada".',
        linkUrl: '/sorteos/sorteo-1',
        autorId: 'user-admin',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    mockedFetchClanSettings.mockResolvedValue(emptySettings);
    mockedFetchEvents.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Nuevo sorteo: Sorteo de temporada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver más' })).toHaveAttribute(
      'href',
      '/sorteos/sorteo-1',
    );
  });
});
