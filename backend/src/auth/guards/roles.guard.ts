import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role, User } from '../../generated/prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user: User }>();
    const user = request.user;

    const isSatisfied =
      !!user &&
      (requiredRoles.includes(user.rol) ||
        (user.rol === Role.SUPER_ADMIN && requiredRoles.includes(Role.ADMIN)));

    if (!isSatisfied) {
      throw new ForbiddenException(
        'No tenés el rol necesario para esta acción.',
      );
    }

    return true;
  }
}
