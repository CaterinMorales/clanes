import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { DonationRulesService } from './donation-rules.service';
import type { CreateDonationRuleInput } from './donation-rules.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('donation-rules')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.ADMIN)
export class DonationRulesController {
  constructor(private readonly donationRulesService: DonationRulesService) {}

  @Get()
  findAll() {
    return this.donationRulesService.findAllWithSummary();
  }

  @Post()
  create(@Body() body: CreateDonationRuleInput) {
    return this.donationRulesService.create(body);
  }

  @Post(':id/aplicar')
  aplicarABarco(@Param('id') id: string, @Body('shipId') shipId: string) {
    return this.donationRulesService.aplicarReglaABarco(id, shipId);
  }
}
