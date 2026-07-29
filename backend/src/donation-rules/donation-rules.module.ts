import { Module } from '@nestjs/common';
import { DonationRulesService } from './donation-rules.service';
import { DonationRulesController } from './donation-rules.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { DiscordNotifierModule } from '../discord/discord-notifier.module';

@Module({
  imports: [NotificationsModule, DiscordNotifierModule],
  controllers: [DonationRulesController],
  providers: [DonationRulesService],
})
export class DonationRulesModule {}
