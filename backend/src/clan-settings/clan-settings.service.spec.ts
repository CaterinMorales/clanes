import { Test, TestingModule } from '@nestjs/testing';
import { ClanSettingsService, CLAN_SETTINGS_ID } from './clan-settings.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ClanSettingsService', () => {
  let service: ClanSettingsService;
  let prisma: {
    clanSettings: {
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      clanSettings: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClanSettingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ClanSettingsService>(ClanSettingsService);
  });

  describe('get', () => {
    it('devuelve la fila existente si ya fue configurada', async () => {
      const existing = {
        id: CLAN_SETTINGS_ID,
        teamspeakUrl: 'https://ts.example.com',
        discordUrl: null,
        whatsappUrl: null,
        youtubeUrl: null,
        discordWebhookUrl: null,
        discordWebhookAccionesUrl: null,
        updatedAt: new Date(),
      };
      prisma.clanSettings.findUnique.mockResolvedValue(existing);

      const result = await service.get();

      expect(prisma.clanSettings.findUnique).toHaveBeenCalledWith({
        where: { id: CLAN_SETTINGS_ID },
      });
      expect(result).toEqual(existing);
    });

    it('devuelve un objeto con todos los campos en null si todavía no se configuró nada', async () => {
      prisma.clanSettings.findUnique.mockResolvedValue(null);

      const result = await service.get();

      expect(result).toEqual({
        id: CLAN_SETTINGS_ID,
        teamspeakUrl: null,
        discordUrl: null,
        whatsappUrl: null,
        youtubeUrl: null,
        discordWebhookUrl: null,
        discordWebhookAccionesUrl: null,
        updatedAt: null,
      });
    });
  });

  describe('update', () => {
    it('actualiza solo los campos indicados vía upsert sobre la fila singleton', async () => {
      prisma.clanSettings.upsert.mockResolvedValue({
        id: CLAN_SETTINGS_ID,
        teamspeakUrl: 'https://ts.example.com',
        discordUrl: undefined,
        whatsappUrl: undefined,
        youtubeUrl: undefined,
      });

      await service.update({ teamspeakUrl: 'https://ts.example.com' });

      expect(prisma.clanSettings.upsert).toHaveBeenCalledWith({
        where: { id: CLAN_SETTINGS_ID },
        create: {
          id: CLAN_SETTINGS_ID,
          teamspeakUrl: 'https://ts.example.com',
          discordUrl: undefined,
          whatsappUrl: undefined,
          youtubeUrl: undefined,
          discordWebhookUrl: undefined,
          discordWebhookAccionesUrl: undefined,
        },
        update: {
          teamspeakUrl: 'https://ts.example.com',
          discordUrl: undefined,
          whatsappUrl: undefined,
          youtubeUrl: undefined,
          discordWebhookUrl: undefined,
          discordWebhookAccionesUrl: undefined,
        },
      });
    });

    it('normaliza un string vacío a null (permite borrar una URL ya cargada)', async () => {
      prisma.clanSettings.upsert.mockResolvedValue({});

      await service.update({ discordUrl: '   ' });

      expect(prisma.clanSettings.upsert).toHaveBeenCalledWith({
        where: { id: CLAN_SETTINGS_ID },
        create: {
          id: CLAN_SETTINGS_ID,
          teamspeakUrl: undefined,
          discordUrl: null,
          whatsappUrl: undefined,
          youtubeUrl: undefined,
          discordWebhookUrl: undefined,
          discordWebhookAccionesUrl: undefined,
        },
        update: {
          teamspeakUrl: undefined,
          discordUrl: null,
          whatsappUrl: undefined,
          youtubeUrl: undefined,
          discordWebhookUrl: undefined,
          discordWebhookAccionesUrl: undefined,
        },
      });
    });

    it('recorta espacios en los valores indicados', async () => {
      prisma.clanSettings.upsert.mockResolvedValue({});

      await service.update({ youtubeUrl: '  https://youtube.com/clan  ' });

      expect(prisma.clanSettings.upsert).toHaveBeenCalledWith({
        where: { id: CLAN_SETTINGS_ID },
        create: {
          id: CLAN_SETTINGS_ID,
          teamspeakUrl: undefined,
          discordUrl: undefined,
          whatsappUrl: undefined,
          youtubeUrl: 'https://youtube.com/clan',
          discordWebhookUrl: undefined,
          discordWebhookAccionesUrl: undefined,
        },
        update: {
          teamspeakUrl: undefined,
          discordUrl: undefined,
          whatsappUrl: undefined,
          youtubeUrl: 'https://youtube.com/clan',
          discordWebhookUrl: undefined,
          discordWebhookAccionesUrl: undefined,
        },
      });
    });

    it('actualiza los dos webhooks de Discord de forma independiente', async () => {
      prisma.clanSettings.upsert.mockResolvedValue({});

      await service.update({
        discordWebhookUrl: 'https://discord.com/api/webhooks/general',
        discordWebhookAccionesUrl: '',
      });

      expect(prisma.clanSettings.upsert).toHaveBeenCalledWith({
        where: { id: CLAN_SETTINGS_ID },
        create: {
          id: CLAN_SETTINGS_ID,
          teamspeakUrl: undefined,
          discordUrl: undefined,
          whatsappUrl: undefined,
          youtubeUrl: undefined,
          discordWebhookUrl: 'https://discord.com/api/webhooks/general',
          discordWebhookAccionesUrl: null,
        },
        update: {
          teamspeakUrl: undefined,
          discordUrl: undefined,
          whatsappUrl: undefined,
          youtubeUrl: undefined,
          discordWebhookUrl: 'https://discord.com/api/webhooks/general',
          discordWebhookAccionesUrl: null,
        },
      });
    });
  });
});
