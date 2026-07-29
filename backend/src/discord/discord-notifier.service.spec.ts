import { Test, TestingModule } from '@nestjs/testing';
import { DiscordNotifierService } from './discord-notifier.service';
import { ClanSettingsService } from '../clan-settings/clan-settings.service';

describe('DiscordNotifierService', () => {
  let service: DiscordNotifierService;
  let clanSettingsService: { get: jest.Mock };
  let fetchMock: jest.Mock;

  beforeEach(async () => {
    clanSettingsService = { get: jest.fn() };
    fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscordNotifierService,
        { provide: ClanSettingsService, useValue: clanSettingsService },
      ],
    }).compile();

    service = module.get<DiscordNotifierService>(DiscordNotifierService);
  });

  describe('enviarGeneral', () => {
    it('llama al webhook general con el mensaje esperado', async () => {
      clanSettingsService.get.mockResolvedValue({
        discordWebhookUrl: 'https://discord.com/api/webhooks/general',
        discordWebhookAccionesUrl: null,
      });

      await service.enviarGeneral(
        'Nuevo sorteo publicado: Sorteo de temporada.',
      );

      expect(fetchMock).toHaveBeenCalledWith(
        'https://discord.com/api/webhooks/general',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: 'Nuevo sorteo publicado: Sorteo de temporada.',
          }),
        },
      );
    });

    it('no llama a fetch si el webhook general no está configurado', async () => {
      clanSettingsService.get.mockResolvedValue({
        discordWebhookUrl: null,
        discordWebhookAccionesUrl: 'https://discord.com/api/webhooks/acciones',
      });

      await service.enviarGeneral('mensaje');

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('no relanza si el POST a Discord falla', async () => {
      clanSettingsService.get.mockResolvedValue({
        discordWebhookUrl: 'https://discord.com/api/webhooks/general',
        discordWebhookAccionesUrl: null,
      });
      fetchMock.mockRejectedValue(new Error('network error'));

      await expect(service.enviarGeneral('mensaje')).resolves.toBeUndefined();
    });
  });

  describe('enviarAccionAdmin', () => {
    it('llama al webhook de acciones con el mensaje esperado', async () => {
      clanSettingsService.get.mockResolvedValue({
        discordWebhookUrl: null,
        discordWebhookAccionesUrl: 'https://discord.com/api/webhooks/acciones',
      });

      await service.enviarAccionAdmin('Nueva solicitud de ingreso pendiente.');

      expect(fetchMock).toHaveBeenCalledWith(
        'https://discord.com/api/webhooks/acciones',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: 'Nueva solicitud de ingreso pendiente.',
          }),
        },
      );
    });

    it('no llama a fetch si el webhook de acciones no está configurado', async () => {
      clanSettingsService.get.mockResolvedValue({
        discordWebhookUrl: 'https://discord.com/api/webhooks/general',
        discordWebhookAccionesUrl: null,
      });

      await service.enviarAccionAdmin('mensaje');

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('no relanza si el POST a Discord falla', async () => {
      clanSettingsService.get.mockResolvedValue({
        discordWebhookUrl: null,
        discordWebhookAccionesUrl: 'https://discord.com/api/webhooks/acciones',
      });
      fetchMock.mockRejectedValue(new Error('network error'));

      await expect(
        service.enviarAccionAdmin('mensaje'),
      ).resolves.toBeUndefined();
    });
  });

  it('no llama a fetch si ningún webhook está configurado', async () => {
    clanSettingsService.get.mockResolvedValue({
      discordWebhookUrl: null,
      discordWebhookAccionesUrl: null,
    });

    await service.enviarGeneral('mensaje');
    await service.enviarAccionAdmin('mensaje');

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
