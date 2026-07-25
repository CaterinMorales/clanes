import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { DesignsService } from './designs.service';
import type {
  MarkWinnersInput,
  ResolveTurnInput,
  SetQueueInput,
} from './designs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('designs')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class DesignsController {
  constructor(private readonly designsService: DesignsService) {}

  @Post(':id/winners')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  markWinners(@Param('id') id: string, @Body() body: MarkWinnersInput) {
    return this.designsService.markWinners(id, body);
  }

  @Get(':id/pending')
  findPending(@Param('id') id: string) {
    return this.designsService.findPending(id);
  }

  @Get(':id/winners')
  findWinners(@Param('id') id: string) {
    return this.designsService.findWinners(id);
  }

  @Post(':id/queue')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  setQueue(@Param('id') id: string, @Body() body: SetQueueInput) {
    return this.designsService.setQueue(id, body);
  }

  @Get(':id/queue')
  findQueue(@Param('id') id: string) {
    return this.designsService.findQueue(id);
  }

  @Patch(':id/queue/turno')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  resolveTurn(@Param('id') id: string, @Body() body: ResolveTurnInput) {
    return this.designsService.resolveTurn(id, body);
  }

  @Delete(':id/queue/:userId')
  @HttpCode(204)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  removeFromQueue(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.designsService.removeFromQueue(id, userId);
  }
}
