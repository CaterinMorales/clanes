import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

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

  private async ensureExists(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }
  }
}
