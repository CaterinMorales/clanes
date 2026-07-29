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
import { RafflesService } from './raffles.service';
import type { CreateSorteoInput, UpdateSorteoInput } from './raffles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role, User } from '../generated/prisma/client';

interface RequestWithUser extends Request {
  user: User;
}

@Controller('sorteos')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.ADMIN)
export class RafflesController {
  constructor(private readonly rafflesService: RafflesService) {}

  @Get()
  findAll() {
    return this.rafflesService.findAll();
  }

  @Get('publicados')
  @Roles(Role.JUGADOR, Role.ADMIN)
  findPublicados() {
    return this.rafflesService.findPublicados();
  }

  @Get(':id')
  @Roles(Role.JUGADOR, Role.ADMIN)
  findOne(@Param('id') id: string) {
    return this.rafflesService.findOne(id);
  }

  @Get(':id/participantes')
  @Roles(Role.JUGADOR, Role.ADMIN)
  findParticipantes(@Param('id') id: string) {
    return this.rafflesService.getParticipantes(id);
  }

  @Post()
  create(@Body() body: CreateSorteoInput) {
    return this.rafflesService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateSorteoInput) {
    return this.rafflesService.update(id, body);
  }

  @Post(':id/publicar')
  publicar(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.rafflesService.publicar(id, req.user.id);
  }

  @Patch(':id/visibilidad')
  actualizarVisibilidad(
    @Param('id') id: string,
    @Body() body: { visible: boolean },
  ) {
    return this.rafflesService.actualizarVisibilidad(id, body.visible);
  }

  @Post(':id/premios/:premioId/sortear')
  sortear(@Param('id') id: string, @Param('premioId') premioId: string) {
    return this.rafflesService.sortear(id, premioId);
  }

  @Post(':id/premios/:premioId/tirar-al-agua')
  tirarAlAgua(@Param('id') id: string, @Param('premioId') premioId: string) {
    return this.rafflesService.tirarAlAgua(id, premioId);
  }

  @Post(':id/premios/:premioId/asignar-por-ranking')
  asignarPorRanking(
    @Param('id') id: string,
    @Param('premioId') premioId: string,
  ) {
    return this.rafflesService.asignarPorRanking(id, premioId);
  }
}
