import { Module } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { DonationsController } from './donations.controller';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { DiscordNotifierModule } from '../discord/discord-notifier.module';

@Module({
  imports: [CloudinaryModule, NotificationsModule, DiscordNotifierModule],
  controllers: [DonationsController],
  providers: [DonationsService],
})
export class DonationsModule {}
