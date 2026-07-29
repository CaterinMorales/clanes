import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { Role, User } from '../../generated/prisma/client';
import { PERMISSION_KEY } from '../decorators/requires-permission.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<string>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermission) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user: User }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException(
        'No tenés el permiso necesario para esta acción.',
      );
    }

    if (user.rol === Role.SUPER_ADMIN) {
      return true;
    }

    const rolePermission = await this.prisma.rolePermission.findFirst({
      where: {
        role: user.rol,
        permission: { clave: requiredPermission },
      },
    });

    if (!rolePermission) {
      throw new ForbiddenException(
        'No tenés el permiso necesario para esta acción.',
      );
    }

    return true;
  }
}
