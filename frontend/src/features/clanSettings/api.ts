import { apiFetch } from '../../lib/api';

export interface ClanSettings {
  id: string;
  teamspeakUrl: string | null;
  discordUrl: string | null;
  whatsappUrl: string | null;
  youtubeUrl: string | null;
  discordWebhookUrl: string | null;
  discordWebhookAccionesUrl: string | null;
  updatedAt: string | null;
}

export interface UpdateClanSettingsInput {
  teamspeakUrl?: string;
  discordUrl?: string;
  whatsappUrl?: string;
  youtubeUrl?: string;
  discordWebhookUrl?: string;
  discordWebhookAccionesUrl?: string;
}

export function fetchClanSettings() {
  return apiFetch<ClanSettings>('/clan-settings');
}

export function updateClanSettings(data: UpdateClanSettingsInput) {
  return apiFetch<ClanSettings>('/clan-settings', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
