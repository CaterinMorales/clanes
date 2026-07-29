import { Module } from '@nestjs/common';
import { DiscordNotifierService } from './discord-notifier.service';
import { ClanSettingsModule } from '../clan-settings/clan-settings.module';

@Module({
  imports: [ClanSettingsModule],
  providers: [DiscordNotifierService],
  exports: [DiscordNotifierService],
})
export class DiscordNotifierModule {}
