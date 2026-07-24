import { Module } from '@nestjs/common';
import { DonationRulesService } from './donation-rules.service';
import { DonationRulesController } from './donation-rules.controller';

@Module({
  controllers: [DonationRulesController],
  providers: [DonationRulesService],
})
export class DonationRulesModule {}
