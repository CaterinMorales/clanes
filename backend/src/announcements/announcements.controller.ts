import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AnnouncementsService } from './announcements.service';
import type { UpdateAnnouncementInput } from './announcements.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role, User } from '../generated/prisma/client';

interface RequestWithUser extends Request {
  user: User;
}

interface CreateAnnouncementBody {
  titulo: string;
  contenido: string;
}

@Controller('announcements')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Get()
  findAll() {
    return this.announcementsService.findAll();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  create(@Req() req: RequestWithUser, @Body() body: CreateAnnouncementBody) {
    return this.announcementsService.create({
      titulo: body.titulo,
      contenido: body.contenido,
      autorId: req.user.id,
    });
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() body: UpdateAnnouncementInput) {
    return this.announcementsService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.announcementsService.remove(id);
  }
}
