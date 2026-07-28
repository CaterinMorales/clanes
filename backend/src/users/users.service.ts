import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Role } from '../generated/prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  findPending() {
    return this.prisma.user.findMany({
      where: { estado: 'PENDIENTE' },
      orderBy: { createdAt: 'asc' },
    });
  }

  async approve(id: string) {
    await this.ensureExists(id);
    const user = await this.prisma.user.update({
      where: { id },
      data: { estado: 'APROBADO' },
    });
    await this.notificationsService.create({
      userId: user.id,
      tipo: 'INGRESO_APROBADO',
      mensaje: 'Tu ingreso al clan fue aprobado.',
    });
    return user;
  }

  async reject(id: string) {
    await this.ensureExists(id);
    const user = await this.prisma.user.update({
      where: { id },
      data: { estado: 'RECHAZADO' },
    });
    await this.notificationsService.create({
      userId: user.id,
      tipo: 'INGRESO_RECHAZADO',
      mensaje: 'Tu ingreso al clan fue rechazado.',
    });
    return user;
  }

  async deactivate(id: string) {
    await this.ensureExists(id);
    return this.prisma.user.update({
      where: { id },
      data: { estado: 'DESACTIVADO' },
    });
  }

  async activate(id: string) {
    await this.ensureExists(id);
    return this.prisma.user.update({
      where: { id },
      data: { estado: 'APROBADO' },
    });
  }

  async updateRole(id: string, nuevoRol: Role) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    if (user.rol === Role.SUPER_ADMIN && nuevoRol !== Role.SUPER_ADMIN) {
      const totalSuperAdmins = await this.prisma.user.count({
        where: { rol: Role.SUPER_ADMIN },
      });
      if (totalSuperAdmins <= 1) {
        throw new BadRequestException(
          'Debe existir al menos un super administrador.',
        );
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { rol: nuevoRol },
    });
  }

  markOnboardingVisto(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { onboardingVisto: true },
    });
  }

  private async ensureExists(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }
  }
}
