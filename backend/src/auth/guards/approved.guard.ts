import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { User } from '../../../generated/prisma/client';

@Injectable()
export class ApprovedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: User }>();
    const user = request.user;

    if (!user || user.estado !== 'APROBADO') {
      throw new ForbiddenException(
        'Tu ingreso al clan todavía no fue aprobado por un administrador.',
      );
    }

    return true;
  }
}
