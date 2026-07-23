import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ShipsService, CreateShipInput } from './ships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../generated/prisma/client';

interface RequestWithUser extends Request {
  user: User;
}

interface CreateShipsBody {
  ships: CreateShipInput[];
}

@Controller('ships')
@UseGuards(JwtAuthGuard)
export class ShipsController {
  constructor(private readonly shipsService: ShipsService) {}

  @Post()
  create(@Req() req: RequestWithUser, @Body() body: CreateShipsBody) {
    return this.shipsService.createMany(req.user.id, body?.ships ?? []);
  }
}
