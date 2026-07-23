import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { DonationsService } from './donations.service';
import type { CreateDonationInput } from './donations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('donations')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.ADMIN)
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @Post()
  create(@Body() body: CreateDonationInput) {
    return this.donationsService.createDirect(body);
  }
}
