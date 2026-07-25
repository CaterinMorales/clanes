import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ClanSettingsService } from './clan-settings.service';
import type { UpdateClanSettingsInput } from './clan-settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('clan-settings')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class ClanSettingsController {
  constructor(private readonly clanSettingsService: ClanSettingsService) {}

  @Get()
  get() {
    return this.clanSettingsService.get();
  }

  @Patch()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  update(@Body() body: UpdateClanSettingsInput) {
    return this.clanSettingsService.update(body);
  }
}
