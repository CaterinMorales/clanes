import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { EventsService } from './events.service';
import type { CreateEventInput } from './events.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequiresPermission } from '../auth/decorators/requires-permission.decorator';
import { Role } from '../generated/prisma/client';

interface CreateDesignBody {
  nombre: string;
}

@Controller('events')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post()
  @UseGuards(PermissionGuard)
  @RequiresPermission('eventos.crear')
  create(@Body() body: CreateEventInput) {
    return this.eventsService.create(body);
  }

  @Post(':id/designs')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @UseInterceptors(FileInterceptor('imagen', { storage: memoryStorage() }))
  async createDesign(
    @Param('id') id: string,
    @Body() body: CreateDesignBody,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const imagenUrl = file
      ? await this.cloudinaryService.uploadImage(file, 'clanes/disenos')
      : undefined;

    return this.eventsService.createDesign(id, {
      nombre: body.nombre,
      imagenUrl,
    });
  }

  @Get()
  findAll(@Query('incluirFinalizados') incluirFinalizados?: string) {
    return this.eventsService.findAll(incluirFinalizados === 'true');
  }

  @Patch(':id')
  @UseGuards(PermissionGuard)
  @RequiresPermission('eventos.editar')
  update(@Param('id') id: string, @Body() body: CreateEventInput) {
    return this.eventsService.update(id, body);
  }
}
