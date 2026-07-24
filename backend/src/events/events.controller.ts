import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { EventsService } from './events.service';
import type { CreateEventInput, CreateDesignInput } from './events.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('events')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  create(@Body() body: CreateEventInput) {
    return this.eventsService.create(body);
  }

  @Post(':id/designs')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  createDesign(@Param('id') id: string, @Body() body: CreateDesignInput) {
    return this.eventsService.createDesign(id, body);
  }

  @Get()
  findAll() {
    return this.eventsService.findAll();
  }
}
