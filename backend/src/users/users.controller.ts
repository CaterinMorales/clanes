import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequiresPermission } from '../auth/decorators/requires-permission.decorator';
import { Role, User } from '../generated/prisma/client';

interface RequestWithUser extends Request {
  user: User;
}

@Controller('users')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch('me/onboarding')
  @Roles(Role.JUGADOR, Role.ADMIN, Role.SUPER_ADMIN)
  markOnboardingVisto(@Req() req: RequestWithUser) {
    return this.usersService.markOnboardingVisto(req.user.id);
  }

  @Get('pending')
  findPending() {
    return this.usersService.findPending();
  }

  @Patch(':id/approve')
  @Roles()
  @UseGuards(PermissionGuard)
  @RequiresPermission('usuarios.aprobar')
  approve(@Param('id') id: string) {
    return this.usersService.approve(id);
  }

  @Patch(':id/reject')
  @Roles()
  @UseGuards(PermissionGuard)
  @RequiresPermission('usuarios.rechazar')
  reject(@Param('id') id: string) {
    return this.usersService.reject(id);
  }

  @Patch(':id/deactivate')
  deactivate(@Param('id') id: string) {
    return this.usersService.deactivate(id);
  }

  @Patch(':id/activate')
  activate(@Param('id') id: string) {
    return this.usersService.activate(id);
  }

  @Patch(':id/rol')
  @Roles(Role.SUPER_ADMIN)
  updateRole(@Param('id') id: string, @Body('rol') rol: Role) {
    return this.usersService.updateRole(id, rol);
  }
}
