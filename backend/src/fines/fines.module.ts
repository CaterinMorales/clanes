import { Module } from '@nestjs/common';
import { FinesService } from './fines.service';
import { FinesController } from './fines.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { DiscordNotifierModule } from '../discord/discord-notifier.module';

@Module({
  imports: [NotificationsModule, DiscordNotifierModule],
  controllers: [FinesController],
  providers: [FinesService],
})
export class FinesModule {}
