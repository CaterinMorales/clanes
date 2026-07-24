import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ShipsService } from './ships.service';
import type { CreateShipInput, UpdateShipInput } from './ships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role, User } from '../generated/prisma/client';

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

  @Get('me')
  findMine(@Req() req: RequestWithUser) {
    return this.shipsService.findMine(req.user.id);
  }

  @Patch(':id')
  @UseGuards(ApprovedGuard, RolesGuard)
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() body: UpdateShipInput) {
    return this.shipsService.updateShip(id, body);
  }
}
