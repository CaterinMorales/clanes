import { Module } from '@nestjs/common';
import { RafflesService } from './raffles.service';
import { RafflesController } from './raffles.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { AnnouncementsModule } from '../announcements/announcements.module';
import { DiscordNotifierModule } from '../discord/discord-notifier.module';

@Module({
  imports: [NotificationsModule, AnnouncementsModule, DiscordNotifierModule],
  controllers: [RafflesController],
  providers: [RafflesService],
})
export class RafflesModule {}
