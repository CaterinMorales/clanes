import { Injectable, Logger } from '@nestjs/common';
import { ClanSettingsService } from '../clan-settings/clan-settings.service';

@Injectable()
export class DiscordNotifierService {
  private readonly logger = new Logger(DiscordNotifierService.name);

  constructor(private readonly clanSettingsService: ClanSettingsService) {}

  async enviarGeneral(mensaje: string): Promise<void> {
    const settings = await this.clanSettingsService.get();
    await this.enviar(settings.discordWebhookUrl, mensaje);
  }

  async enviarAccionAdmin(mensaje: string): Promise<void> {
    const settings = await this.clanSettingsService.get();
    await this.enviar(settings.discordWebhookAccionesUrl, mensaje);
  }

  private async enviar(
    webhookUrl: string | null | undefined,
    mensaje: string,
  ): Promise<void> {
    if (!webhookUrl) {
      return;
    }

    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: mensaje }),
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo enviar el mensaje al webhook de Discord: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
