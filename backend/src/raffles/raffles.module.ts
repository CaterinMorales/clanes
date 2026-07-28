import { Module } from '@nestjs/common';
import { RafflesService } from './raffles.service';
import { RafflesController } from './raffles.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { AnnouncementsModule } from '../announcements/announcements.module';

@Module({
  imports: [NotificationsModule, AnnouncementsModule],
  controllers: [RafflesController],
  providers: [RafflesService],
})
export class RafflesModule {}
