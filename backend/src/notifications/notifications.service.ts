import { Injectable } from '@nestjs/common';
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
}
