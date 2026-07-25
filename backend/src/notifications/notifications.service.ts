import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType } from '../generated/prisma/enums';

export interface CreateNotificationInput {
  userId: string;
  tipo: NotificationType;
  mensaje: string;
  referenciaId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  create(input: CreateNotificationInput) {
    return this.prisma.notification.create({
      data: {
        userId: input.userId,
        tipo: input.tipo,
        mensaje: input.mensaje,
        referenciaId: input.referenciaId,
      },
    });
  }

  createMany(inputs: CreateNotificationInput[]) {
    if (inputs.length === 0) {
      return Promise.resolve({ count: 0 });
    }
    return this.prisma.notification.createMany({
      data: inputs.map((input) => ({
        userId: input.userId,
        tipo: input.tipo,
        mensaje: input.mensaje,
        referenciaId: input.referenciaId,
      })),
    });
  }

  findMe(userId: string, soloNoLeidas?: boolean) {
    return this.prisma.notification.findMany({
      where: {
        userId,
        ...(soloNoLeidas ? { leida: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });
    if (!notification || notification.userId !== userId) {
      throw new NotFoundException('Notificación no encontrada.');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { leida: true },
    });
  }

  markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, leida: false },
      data: { leida: true },
    });
  }
}
