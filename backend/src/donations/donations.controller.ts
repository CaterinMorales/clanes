import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import type { Request } from 'express';
import { DonationsService } from './donations.service';
import type {
  CreateDonationInput,
  UpdateDonationInput,
} from './donations.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequiresPermission } from '../auth/decorators/requires-permission.decorator';
import { Role, User } from '../generated/prisma/client';
import type { Moneda } from '../generated/prisma/enums';

interface RequestWithUser extends Request {
  user: User;
}

interface CreateDonationRequestBody {
  shipId?: string;
  monto: string;
  moneda: string;
  motivo: string;
}

@Controller('donations')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class DonationsController {
  constructor(
    private readonly donationsService: DonationsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  create(@Body() body: CreateDonationInput) {
    return this.donationsService.createDirect(body);
  }

  @Get('pending')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  findPending() {
    return this.donationsService.findPending();
  }

  @Get('me')
  findMe(@Req() req: RequestWithUser) {
    return this.donationsService.findMe(req.user.id);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  findAll(@Query('tipo') tipo?: string, @Query('estado') estado?: string) {
    return this.donationsService.findAll({ tipo, estado });
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  updateDonation(@Param('id') id: string, @Body() body: UpdateDonationInput) {
    return this.donationsService.updateDonation(id, body);
  }

  @Patch(':id/approve')
  @UseGuards(PermissionGuard)
  @RequiresPermission('donaciones.aprobar')
  approve(@Param('id') id: string) {
    return this.donationsService.approve(id);
  }

  @Patch(':id/reject')
  @UseGuards(PermissionGuard)
  @RequiresPermission('donaciones.rechazar')
  reject(
    @Param('id') id: string,
    @Body('motivoRechazo') motivoRechazo: string,
  ) {
    return this.donationsService.reject(id, motivoRechazo);
  }

  @Post('request')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('evidencia', { storage: memoryStorage() }))
  async createRequest(
    @Req() req: RequestWithUser,
    @Body() body: CreateDonationRequestBody,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const evidenciaUrl = file
      ? await this.cloudinaryService.uploadImage(file)
      : undefined;

    return this.donationsService.createRequest(
      req.user.id,
      {
        shipId: body.shipId,
        monto: Number(body.monto),
        moneda: body.moneda as Moneda,
        motivo: body.motivo,
      },
      evidenciaUrl,
    );
  }

  @Patch(':id/evidencia')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('evidencia', { storage: memoryStorage() }))
  async attachEvidence(
    @Req() req: RequestWithUser,
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Debe adjuntar una imagen como evidencia.');
    }
    const evidenciaUrl = await this.cloudinaryService.uploadImage(file);

    return this.donationsService.attachEvidence(id, req.user.id, evidenciaUrl);
  }
}
