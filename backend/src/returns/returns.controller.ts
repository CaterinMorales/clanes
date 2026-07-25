import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ReturnsService } from './returns.service';
import type { CreateReturnInput } from './returns.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('returns')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.ADMIN)
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Get('summary')
  findSummary() {
    return this.returnsService.findSummary();
  }

  @Post()
  create(@Body() body: CreateReturnInput) {
    return this.returnsService.create(body);
  }
}
