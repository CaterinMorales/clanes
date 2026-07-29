import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Request } from 'express';
import { ShipsService } from './ships.service';
import type {
  CreateShipInput,
  UpdateMyShipInput,
  UpdateShipInput,
} from './ships.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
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
  constructor(
    private readonly shipsService: ShipsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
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

  @Patch(':id/mine')
  updateMine(
    @Param('id') id: string,
    @Req() req: RequestWithUser,
    @Body() body: UpdateMyShipInput,
  ) {
    return this.shipsService.updateMine(req.user.id, id, body);
  }

  @Delete(':id/mine')
  @HttpCode(204)
  removeMine(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.shipsService.removeMine(req.user.id, id);
  }

  @Patch(':id/imagen')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('imagen', { storage: memoryStorage() }))
  async updateMyImage(
    @Param('id') id: string,
    @Req() req: RequestWithUser,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Debe adjuntar una imagen.');
    }
    const imagenUrl = await this.cloudinaryService.uploadImage(
      file,
      'clanes/barcos',
    );

    return this.shipsService.updateMyImage(req.user.id, id, imagenUrl);
  }
}
