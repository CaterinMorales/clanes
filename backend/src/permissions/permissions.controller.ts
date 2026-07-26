import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

interface SetRolePermissionBody {
  role: Role;
  habilitado: boolean;
}

@Controller('permissions')
@UseGuards(JwtAuthGuard, ApprovedGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  findAll() {
    return this.permissionsService.findAll();
  }

  @Patch(':id/roles')
  setRolePermission(
    @Param('id') id: string,
    @Body() body: SetRolePermissionBody,
  ) {
    return this.permissionsService.setRolePermission(
      id,
      body.role,
      body.habilitado,
    );
  }
}
