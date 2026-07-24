import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { FinesService } from './fines.service';
import type { CreateFineInput } from './fines.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('fines')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.ADMIN)
export class FinesController {
  constructor(private readonly finesService: FinesService) {}

  @Post()
  create(@Body() body: CreateFineInput) {
    return this.finesService.create(body);
  }
}
