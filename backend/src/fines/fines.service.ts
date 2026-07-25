import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Moneda } from '../generated/prisma/enums';

const MONEDAS_VALIDAS = Object.values(Moneda);

export interface CreateFineInput {
  monto: number;
  moneda: Moneda;
  motivo: string;
  fechaLimite: string;
  paraTodos: boolean;
  userIds?: string[];
}

@Injectable()
export class FinesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(input: CreateFineInput) {
    const fechaLimite = this.validate(input);

    const destinatarios = await this.resolveDestinatarios(input);

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.donation.createMany({
        data: destinatarios.map((userId) => ({
          userId,
          monto: input.monto,
          moneda: input.moneda,
          motivo: input.motivo.trim(),
          tipo: 'MULTA' as const,
          estado: 'PENDIENTE' as const,
          fechaLimite,
        })),
      });

      return { multasGeneradas: destinatarios.length };
    });

    if (destinatarios.length > 0) {
      await this.notificationsService.createMany(
        destinatarios.map((userId) => ({
          userId,
          tipo: 'OBLIGACION_GENERADA' as const,
          mensaje: `Se te aplicó una multa pendiente: ${input.motivo.trim()}.`,
        })),
      );
    }

    return result;
  }

  private async resolveDestinatarios(input: CreateFineInput) {
    if (input.paraTodos) {
      const jugadores = await this.prisma.user.findMany({
        where: { estado: 'APROBADO' },
        select: { id: true },
      });
      return jugadores.map((jugador) => jugador.id);
    }

    const userIds = input.userIds ?? [];
    const jugadores = await this.prisma.user.findMany({
      where: { id: { in: userIds }, estado: 'APROBADO' },
      select: { id: true },
    });

    if (jugadores.length !== userIds.length) {
      throw new BadRequestException(
        'Uno o más jugadores destinatarios no existen o no están aprobados.',
      );
    }

    return jugadores.map((jugador) => jugador.id);
  }

  private validate(input: CreateFineInput): Date {
    if (
      typeof input.monto !== 'number' ||
      Number.isNaN(input.monto) ||
      input.monto <= 0
    ) {
      throw new BadRequestException('El monto debe ser mayor a 0.');
    }
    if (!MONEDAS_VALIDAS.includes(input.moneda)) {
      throw new BadRequestException('Moneda inválida.');
    }
    if (!input.motivo?.trim()) {
      throw new BadRequestException('El motivo es obligatorio.');
    }
    if (!input.paraTodos && (!input.userIds || input.userIds.length === 0)) {
      throw new BadRequestException(
        'Debe indicar al menos un destinatario si no es para todos.',
      );
    }

    const fechaLimite = new Date(input.fechaLimite);
    if (Number.isNaN(fechaLimite.getTime())) {
      throw new BadRequestException('La fecha límite no es válida.');
    }
    if (fechaLimite.getTime() <= Date.now()) {
      throw new BadRequestException('La fecha límite debe ser futura.');
    }

    return fechaLimite;
  }
}
