import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export const CLAN_SETTINGS_ID = 'singleton';

export interface UpdateClanSettingsInput {
  teamspeakUrl?: string | null;
  discordUrl?: string | null;
  whatsappUrl?: string | null;
  youtubeUrl?: string | null;
  discordWebhookUrl?: string | null;
  discordWebhookAccionesUrl?: string | null;
}

@Injectable()
export class ClanSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const settings = await this.prisma.clanSettings.findUnique({
      where: { id: CLAN_SETTINGS_ID },
    });

    return (
      settings ?? {
        id: CLAN_SETTINGS_ID,
        teamspeakUrl: null,
        discordUrl: null,
        whatsappUrl: null,
        youtubeUrl: null,
        discordWebhookUrl: null,
        discordWebhookAccionesUrl: null,
        updatedAt: null,
      }
    );
  }

  async update(input: UpdateClanSettingsInput) {
    const data = {
      teamspeakUrl: normalize(input.teamspeakUrl),
      discordUrl: normalize(input.discordUrl),
      whatsappUrl: normalize(input.whatsappUrl),
      youtubeUrl: normalize(input.youtubeUrl),
      discordWebhookUrl: normalize(input.discordWebhookUrl),
      discordWebhookAccionesUrl: normalize(input.discordWebhookAccionesUrl),
    };

    return this.prisma.clanSettings.upsert({
      where: { id: CLAN_SETTINGS_ID },
      create: { id: CLAN_SETTINGS_ID, ...data },
      update: data,
    });
  }
}

function normalize(value: string | null | undefined) {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}
