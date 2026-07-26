import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { DesignsService } from './designs.service';
import type {
  CreateWinClaimInput,
  JoinQueueInput,
  MarkWinnersInput,
  ResolveTurnInput,
  ResolveWinClaimInput,
  SetQueueInput,
} from './designs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role, User } from '../generated/prisma/client';

interface RequestWithUser extends Request {
  user: User;
}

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

  @Post(':id/queue/join')
  joinQueue(
    @Param('id') id: string,
    @Req() req: RequestWithUser,
    @Body() body: JoinQueueInput,
  ) {
    return this.designsService.joinQueue(
      id,
      { id: req.user.id, rol: req.user.rol },
      body,
    );
  }

  @Delete(':id/queue/:shipId')
  @HttpCode(204)
  removeFromQueue(
    @Param('id') id: string,
    @Param('shipId') shipId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.designsService.removeFromQueue(id, shipId, {
      id: req.user.id,
      rol: req.user.rol,
    });
  }

  @Post(':id/winners/claim')
  createWinClaim(
    @Param('id') id: string,
    @Req() req: RequestWithUser,
    @Body() body: CreateWinClaimInput,
  ) {
    return this.designsService.createWinClaim(
      id,
      { id: req.user.id, rol: req.user.rol },
      body,
    );
  }

  @Get(':id/winners/claims')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  findWinClaims(@Param('id') id: string) {
    return this.designsService.findWinClaims(id);
  }

  @Patch(':id/winners/claims/:claimId')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  resolveWinClaim(
    @Param('id') id: string,
    @Param('claimId') claimId: string,
    @Body() body: ResolveWinClaimInput,
  ) {
    return this.designsService.resolveWinClaim(id, claimId, body);
  }
}
