import { Module } from '@nestjs/common';
import { DonationRulesService } from './donation-rules.service';
import { DonationRulesController } from './donation-rules.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [DonationRulesController],
  providers: [DonationRulesService],
})
export class DonationRulesModule {}
