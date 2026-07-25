import { Module } from '@nestjs/common';
import { ClanSettingsService } from './clan-settings.service';
import { ClanSettingsController } from './clan-settings.controller';

@Module({
  controllers: [ClanSettingsController],
  providers: [ClanSettingsService],
})
export class ClanSettingsModule {}
