import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../generated/prisma/client';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: { clave: 'asc' },
      include: { roles: true },
    });

    return permissions.map((permission) => ({
      id: permission.id,
      clave: permission.clave,
      etiqueta: permission.etiqueta,
      descripcion: permission.descripcion,
      roles: permission.roles.map((rolePermission) => rolePermission.role),
    }));
  }

  async setRolePermission(
    permissionId: string,
    role: Role,
    habilitado: boolean,
  ) {
    const permission = await this.prisma.permission.findUnique({
      where: { id: permissionId },
    });
    if (!permission) {
      throw new NotFoundException('Permiso no encontrado.');
    }

    if (habilitado) {
      await this.prisma.rolePermission.upsert({
        where: { role_permissionId: { role, permissionId } },
        update: {},
        create: { role, permissionId },
      });
    } else {
      await this.prisma.rolePermission.deleteMany({
        where: { role, permissionId },
      });
    }

    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { permissionId },
    });

    return {
      id: permission.id,
      clave: permission.clave,
      etiqueta: permission.etiqueta,
      descripcion: permission.descripcion,
      roles: rolePermissions.map((rolePermission) => rolePermission.role),
    };
  }
}
