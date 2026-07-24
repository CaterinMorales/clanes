import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { EnemiesService } from './enemies.service';
import type { CreateEnemyInput, UpdateEnemyInput } from './enemies.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('enemies')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class EnemiesController {
  constructor(private readonly enemiesService: EnemiesService) {}

  @Get()
  findAll() {
    return this.enemiesService.findAll();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  create(@Body() body: CreateEnemyInput) {
    return this.enemiesService.create(body);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() body: UpdateEnemyInput) {
    return this.enemiesService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.enemiesService.remove(id);
  }
}
