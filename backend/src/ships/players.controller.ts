import { Controller, Get, UseGuards } from '@nestjs/common';
import { ShipsService } from './ships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';

@Controller('players')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class PlayersController {
  constructor(private readonly shipsService: ShipsService) {}

  @Get()
  findPlayers() {
    return this.shipsService.findPlayers();
  }
}
